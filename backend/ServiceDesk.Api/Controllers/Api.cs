using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ServiceDesk.Api.Data;
using ServiceDesk.Api.Models;
using ServiceDesk.Api.Services;

namespace ServiceDesk.Api.Controllers;

public record LoginRequest(string Email, string Password);
public record UserDto(int Id, string Email, string FullName, string Role, int? TechnicianId);
public record LoginResponse(string Token, UserDto User);
public record IntakeRequest(string Name, string Phone, string Address, string Category, string Description, string? Priority);
public record AssignRequest(int TechnicianId, DateTime? ScheduledAt);
public record PartUse(int PartId, int Qty);
public record CompleteRequest(decimal LaborCost, string? Note);
public record CloseRequest(string SignedBy, string SignatureData);
public record RestockRequest(int Qty);
public record PartLine(int PartId, string Name, string Sku, int Qty, decimal UnitPrice, decimal Total);
public record EventDto(string Text, string By, DateTime At);
public record OrderDto(int Id, string Number, string Customer, string CustomerPhone, string Address, string Category, string Description, string Priority,
    string Status, int? TechnicianId, string? Technician, DateTime? ScheduledAt, decimal LaborCost, decimal PartsCost, decimal Total,
    string? SignedBy, bool HasSignature, DateTime CreatedAt, DateTime? ClosedAt, List<PartLine> Parts, List<EventDto> Events);

static class Map
{
    public static IQueryable<WorkOrder> Full(AppDbContext db) =>
        db.Orders.Include(o => o.Customer).Include(o => o.Technician).Include(o => o.Parts).ThenInclude(p => p.Part).Include(o => o.Events);
    public static OrderDto Dto(WorkOrder o)
    {
        var lines = o.Parts.Select(p => new PartLine(p.PartId, p.Part?.Name ?? "", p.Part?.Sku ?? "", p.Qty, p.UnitPrice, p.Qty * p.UnitPrice)).ToList();
        var pc = lines.Sum(l => l.Total);
        return new(o.Id, o.Number, o.Customer?.Name ?? "", o.Customer?.Phone ?? "", o.Customer?.Address ?? "", o.Category, o.Description, o.Priority.ToString(),
            o.Status.ToString(), o.TechnicianId, o.Technician?.Name, o.ScheduledAt, o.LaborCost, pc, o.LaborCost + pc, o.SignedBy, !string.IsNullOrEmpty(o.SignatureData),
            o.CreatedAt, o.ClosedAt, lines, o.Events.OrderBy(e => e.At).Select(e => new EventDto(e.Text, e.By, e.At)).ToList());
    }
}

[ApiController, Route("api/auth")]
public class AuthController(AppDbContext db, TokenService tokens) : ControllerBase
{
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest r)
    {
        var email = (r.Email ?? "").Trim().ToLowerInvariant();
        var u = await db.Users.FirstOrDefaultAsync(x => x.Email == email);
        if (u == null || !PasswordService.Verify(r.Password ?? "", u.PasswordHash)) return Unauthorized(new { message = "Wrong email or password." });
        return new LoginResponse(tokens.Create(u), new UserDto(u.Id, u.Email, u.FullName, u.Role, u.TechnicianId));
    }
}

[ApiController, Route("api/public")]
public class PublicController(AppDbContext db) : ControllerBase
{
    static readonly string[] Cats = ["AC", "Elevator", "Appliance", "Home"];

    // Customer-facing intake, no login.
    [HttpPost("requests")]
    public async Task<IActionResult> Intake(IntakeRequest r)
    {
        if (string.IsNullOrWhiteSpace(r.Name) || string.IsNullOrWhiteSpace(r.Phone) || string.IsNullOrWhiteSpace(r.Description) || r.Description.Length < 5)
            return BadRequest(new { message = "Name, phone and a short description are required." });
        if (!Cats.Contains(r.Category)) return BadRequest(new { message = "Unknown category." });
        var c = new Customer { Name = r.Name.Trim(), Phone = r.Phone.Trim(), Address = (r.Address ?? "").Trim() };
        var pr = Enum.TryParse<Priority>(r.Priority, true, out var p) ? p : Priority.Normal;
        var o = new WorkOrder { Customer = c, Category = r.Category, Description = r.Description.Trim(), Priority = pr, Number = $"WO-{await db.Orders.MaxAsync(x => x.Id) + 1001}" };
        o.Events.Add(new OrderEvent { Text = "Request received", By = "customer" });
        db.Orders.Add(o); await db.SaveChangesAsync();
        return Ok(new { o.Number, Status = o.Status.ToString() });
    }

    [HttpGet("orders/{number}")]
    public async Task<IActionResult> Status(string number)
    {
        var o = await db.Orders.Include(x => x.Events).FirstOrDefaultAsync(x => x.Number == number.Trim().ToUpper());
        if (o == null) return NotFound(new { message = "Request number not found." });
        return Ok(new { o.Number, o.Category, Status = o.Status.ToString(), o.ScheduledAt, Events = o.Events.OrderBy(e => e.At).Select(e => new { e.Text, e.At }) });
    }
}

[ApiController, Authorize, Route("api/orders")]
public class OrdersController(AppDbContext db) : ControllerBase
{
    string Who => User.Identity?.Name ?? "";
    bool Mine(WorkOrder o) => User.Role() != "Technician" || o.TechnicianId == User.TechnicianId();

    [HttpGet]
    public async Task<List<OrderDto>> List([FromQuery] string? status, [FromQuery] string? q)
    {
        var query = Map.Full(db);
        if (User.Role() == "Technician") { var t = User.TechnicianId(); query = query.Where(o => o.TechnicianId == t); }
        if (Enum.TryParse<OrderStatus>(status, true, out var st)) query = query.Where(o => o.Status == st);
        if (!string.IsNullOrWhiteSpace(q)) { var s = q.Trim().ToLower(); query = query.Where(o => o.Number.ToLower().Contains(s) || o.Customer!.Name.ToLower().Contains(s) || o.Description.ToLower().Contains(s)); }
        return (await query.OrderByDescending(o => o.CreatedAt).ToListAsync()).Select(Map.Dto).ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDto>> Get(int id)
    {
        var o = await Map.Full(db).FirstOrDefaultAsync(x => x.Id == id);
        if (o == null) return NotFound();
        if (!Mine(o)) return Forbid();
        return Map.Dto(o);
    }

    [Authorize(Roles = "Admin,Dispatcher"), HttpPost("{id:int}/assign")]
    public async Task<IActionResult> Assign(int id, AssignRequest r)
    {
        var o = await Map.Full(db).FirstOrDefaultAsync(x => x.Id == id); if (o == null) return NotFound();
        if (o.Status is not (OrderStatus.Open or OrderStatus.Assigned)) return BadRequest(new { message = $"Cannot assign an order that is {o.Status}." });
        var t = await db.Technicians.FindAsync(r.TechnicianId);
        if (t == null || !t.Active) return BadRequest(new { message = "Technician not available." });
        o.TechnicianId = t.Id; o.Technician = t; o.Status = OrderStatus.Assigned; o.ScheduledAt = r.ScheduledAt ?? DateTime.UtcNow.AddDays(1);
        o.Events.Add(new OrderEvent { Text = $"Assigned to {t.Name}" + (t.Skill != o.Category ? $" (skill {t.Skill}, job {o.Category})" : ""), By = Who });
        await db.SaveChangesAsync(); return Ok(Map.Dto(o));
    }

    [Authorize(Roles = "Admin,Dispatcher"), HttpPost("{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id)
    {
        var o = await Map.Full(db).FirstOrDefaultAsync(x => x.Id == id); if (o == null) return NotFound();
        if (o.Status is not (OrderStatus.Open or OrderStatus.Assigned)) return BadRequest(new { message = "Only open or assigned orders can be cancelled." });
        o.Status = OrderStatus.Cancelled; o.Events.Add(new OrderEvent { Text = "Cancelled", By = Who });
        await db.SaveChangesAsync(); return Ok(Map.Dto(o));
    }

    [HttpPost("{id:int}/start")]
    public async Task<IActionResult> Start(int id)
    {
        var o = await Map.Full(db).FirstOrDefaultAsync(x => x.Id == id); if (o == null) return NotFound();
        if (!Mine(o)) return Forbid();
        if (o.Status != OrderStatus.Assigned) return BadRequest(new { message = "Only assigned orders can be started." });
        o.Status = OrderStatus.InProgress; o.Events.Add(new OrderEvent { Text = "Work started", By = Who });
        await db.SaveChangesAsync(); return Ok(Map.Dto(o));
    }

    [HttpPost("{id:int}/parts")]
    public async Task<IActionResult> UsePart(int id, PartUse r)
    {
        var o = await Map.Full(db).FirstOrDefaultAsync(x => x.Id == id); if (o == null) return NotFound();
        if (!Mine(o)) return Forbid();
        if (o.Status != OrderStatus.InProgress) return BadRequest(new { message = "Parts can only be added while the work is in progress." });
        if (r.Qty <= 0) return BadRequest(new { message = "Quantity must be positive." });
        var p = await db.Parts.FindAsync(r.PartId); if (p == null) return BadRequest(new { message = "Unknown part." });
        if (p.Stock < r.Qty) return BadRequest(new { message = $"Only {p.Stock} of {p.Name} in stock." });
        p.Stock -= r.Qty;
        var line = o.Parts.FirstOrDefault(x => x.PartId == p.Id);
        if (line != null) line.Qty += r.Qty; else o.Parts.Add(new WorkOrderPart { PartId = p.Id, Part = p, Qty = r.Qty, UnitPrice = p.UnitPrice });
        o.Events.Add(new OrderEvent { Text = $"Used {r.Qty} x {p.Name}", By = Who });
        await db.SaveChangesAsync(); return Ok(Map.Dto(o));
    }

    [HttpPost("{id:int}/complete")]
    public async Task<IActionResult> Complete(int id, CompleteRequest r)
    {
        var o = await Map.Full(db).FirstOrDefaultAsync(x => x.Id == id); if (o == null) return NotFound();
        if (!Mine(o)) return Forbid();
        if (o.Status != OrderStatus.InProgress) return BadRequest(new { message = "Only in-progress orders can be completed." });
        if (r.LaborCost < 0) return BadRequest(new { message = "Labor cost cannot be negative." });
        o.LaborCost = r.LaborCost; o.Status = OrderStatus.Completed;
        o.Events.Add(new OrderEvent { Text = "Work completed" + (string.IsNullOrWhiteSpace(r.Note) ? "" : $": {r.Note}"), By = Who });
        await db.SaveChangesAsync(); return Ok(Map.Dto(o));
    }

    // Closing needs the customer's signature (name + drawn signature image data).
    [HttpPost("{id:int}/close")]
    public async Task<IActionResult> Close(int id, CloseRequest r)
    {
        var o = await Map.Full(db).FirstOrDefaultAsync(x => x.Id == id); if (o == null) return NotFound();
        if (!Mine(o)) return Forbid();
        if (o.Status != OrderStatus.Completed) return BadRequest(new { message = "Only completed orders can be closed." });
        if (string.IsNullOrWhiteSpace(r.SignedBy) || string.IsNullOrWhiteSpace(r.SignatureData) || !r.SignatureData.StartsWith("data:image/") || r.SignatureData.Length > 200_000)
            return BadRequest(new { message = "Customer name and a signature are required to close the order." });
        o.SignedBy = r.SignedBy.Trim(); o.SignatureData = r.SignatureData; o.Status = OrderStatus.Closed; o.ClosedAt = DateTime.UtcNow;
        o.Events.Add(new OrderEvent { Text = $"Signed by {o.SignedBy}, order closed", By = Who });
        await db.SaveChangesAsync(); return Ok(Map.Dto(o));
    }

    [HttpGet("{id:int}/signature")]
    public async Task<IActionResult> Signature(int id)
    {
        var o = await db.Orders.FindAsync(id); if (o == null) return NotFound();
        if (!Mine(o)) return Forbid();
        return string.IsNullOrEmpty(o.SignatureData) ? NotFound() : Ok(new { data = o.SignatureData });
    }
}

[ApiController, Authorize, Route("api/resources")]
public class ResourcesController(AppDbContext db) : ControllerBase
{
    [HttpGet("technicians")]
    public async Task<IActionResult> Techs()
    {
        if (User.Role() == "Technician") return Forbid();
        var active = await db.Orders.Where(o => o.Status == OrderStatus.Assigned || o.Status == OrderStatus.InProgress).GroupBy(o => o.TechnicianId).Select(g => new { id = g.Key, n = g.Count() }).ToListAsync();
        return Ok((await db.Technicians.OrderBy(t => t.Id).ToListAsync()).Select(t => new { t.Id, t.Name, t.Skill, t.Phone, t.Active, openJobs = active.FirstOrDefault(a => a.id == t.Id)?.n ?? 0 }));
    }
    [HttpGet("parts")] public Task<List<Part>> Parts() => db.Parts.OrderBy(p => p.Name).ToListAsync();

    [Authorize(Roles = "Admin"), HttpPost("parts/{id:int}/restock")]
    public async Task<IActionResult> Restock(int id, RestockRequest r)
    {
        var p = await db.Parts.FindAsync(id); if (p == null) return NotFound();
        if (r.Qty <= 0) return BadRequest(new { message = "Quantity must be positive." });
        p.Stock += r.Qty; await db.SaveChangesAsync(); return Ok(p);
    }
}

[ApiController, Authorize, Route("api/dashboard")]
public class DashboardController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        IQueryable<WorkOrder> q = db.Orders.Include(o => o.Parts);
        if (User.Role() == "Technician") { var t = User.TechnicianId(); q = q.Where(o => o.TechnicianId == t); }
        var list = await q.ToListAsync();
        var closed = list.Where(o => o.Status == OrderStatus.Closed).ToList();
        decimal Total(WorkOrder o) => o.LaborCost + o.Parts.Sum(p => p.Qty * p.UnitPrice);
        var isTech = User.Role() == "Technician";
        return Ok(new
        {
            open = list.Count(o => o.Status == OrderStatus.Open), assigned = list.Count(o => o.Status == OrderStatus.Assigned),
            inProgress = list.Count(o => o.Status == OrderStatus.InProgress), awaitingSignature = list.Count(o => o.Status == OrderStatus.Completed),
            closed = closed.Count, revenue = isTech ? (decimal?)null : closed.Sum(Total),
            avgResolutionHours = closed.Count == 0 ? 0 : Math.Round(closed.Average(o => (o.ClosedAt!.Value - o.CreatedAt).TotalHours), 1),
            urgentOpen = list.Count(o => o.Priority == Priority.Urgent && o.Status is OrderStatus.Open or OrderStatus.Assigned or OrderStatus.InProgress),
            byStatus = Enum.GetValues<OrderStatus>().Select(s => new { status = s.ToString(), count = list.Count(o => o.Status == s) }),
            byCategory = list.GroupBy(o => o.Category).Select(g => new { category = g.Key, count = g.Count() }),
            lowStock = isTech ? null : await db.Parts.Where(p => p.Stock <= p.ReorderLevel).Select(p => new { p.Id, p.Name, p.Stock, p.ReorderLevel }).ToListAsync()
        });
    }
}

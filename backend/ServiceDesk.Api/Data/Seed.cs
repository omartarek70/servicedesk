using Microsoft.EntityFrameworkCore;
using ServiceDesk.Api.Models;
using ServiceDesk.Api.Services;
namespace ServiceDesk.Api.Data;

public static class Seed
{
    public static async Task RunAsync(AppDbContext db)
    {
        if (await db.Users.AnyAsync()) return;
        var rnd = new Random(11);
        var techs = new[] {
            new Technician { Name = "Ahmed Fathy", Skill = "AC", Phone = "+20 100 777 0101" },
            new Technician { Name = "Samir Gaber", Skill = "Elevator", Phone = "+20 101 777 0102" },
            new Technician { Name = "Mostafa Reda", Skill = "Appliance", Phone = "+20 102 777 0103" },
            new Technician { Name = "Ali Hamdy", Skill = "Home", Phone = "+20 106 777 0104" } };
        db.Technicians.AddRange(techs);
        var customers = new[] {
            new Customer { Name = "Hotel Nile View", Phone = "+20 2 555 1001", Address = "Corniche, Minya" },
            new Customer { Name = "Dr. Mona Clinic", Phone = "+20 100 555 1002", Address = "Mallawi St 14, Minya" },
            new Customer { Name = "Al Salam Tower", Phone = "+20 100 555 1003", Address = "El Gomhoria 55, Assiut" },
            new Customer { Name = "Ibrahim Villa", Phone = "+20 111 555 1004", Address = "New Minya, Block 7" },
            new Customer { Name = "Sunrise School", Phone = "+20 122 555 1005", Address = "Abu Hilal, Minya" },
            new Customer { Name = "Fresh Mart", Phone = "+20 128 555 1006", Address = "Port Said St 9, Minya" } };
        db.Customers.AddRange(customers);
        var parts = new[] {
            new Part { Sku = "AC-CAP-35", Name = "AC capacitor 35uF", Stock = 24, UnitPrice = 180 },
            new Part { Sku = "AC-GAS-R32", Name = "R32 gas refill (kg)", Stock = 12, UnitPrice = 650 },
            new Part { Sku = "EL-BTN-02", Name = "Elevator call button", Stock = 8, UnitPrice = 420 },
            new Part { Sku = "EL-DOOR-RL", Name = "Elevator door roller", Stock = 3, UnitPrice = 900, ReorderLevel = 4 },
            new Part { Sku = "AP-PUMP-W", Name = "Washing machine pump", Stock = 9, UnitPrice = 540 },
            new Part { Sku = "AP-THERM", Name = "Fridge thermostat", Stock = 2, UnitPrice = 310, ReorderLevel = 4 },
            new Part { Sku = "HM-TAP-01", Name = "Mixer tap", Stock = 15, UnitPrice = 360 } };
        db.Parts.AddRange(parts);
        await db.SaveChangesAsync();
        db.Users.AddRange(
            new User { Email = "admin@servicedesk.demo", FullName = "Dina Salah (Admin)", Role = "Admin", PasswordHash = PasswordService.Hash("Demo@12345") },
            new User { Email = "dispatcher@servicedesk.demo", FullName = "Omar Hegazy (Dispatcher)", Role = "Dispatcher", PasswordHash = PasswordService.Hash("Demo@12345") },
            new User { Email = "tech@servicedesk.demo", FullName = "Ahmed Fathy (Technician)", Role = "Technician", TechnicianId = techs[0].Id, PasswordHash = PasswordService.Hash("Demo@12345") });

        var cats = new[] { "AC", "Elevator", "Appliance", "Home" };
        var issues = new Dictionary<string, string[]> {
            ["AC"] = new[] { "Split unit not cooling", "Water leaking from indoor unit", "Compressor noise" },
            ["Elevator"] = new[] { "Door does not close fully", "Call button not responding", "Jerk when stopping at 4th floor" },
            ["Appliance"] = new[] { "Washing machine will not drain", "Fridge not freezing", "Oven thermostat fault" },
            ["Home"] = new[] { "Kitchen tap leaking", "Socket sparks", "Water heater not heating" } };
        var statuses = new[] { OrderStatus.Closed, OrderStatus.Closed, OrderStatus.Closed, OrderStatus.Completed, OrderStatus.InProgress, OrderStatus.InProgress, OrderStatus.Assigned, OrderStatus.Open, OrderStatus.Open };
        for (int i = 0; i < 28; i++)
        {
            var cat = cats[rnd.Next(4)]; var st = statuses[i % statuses.Length];
            var created = DateTime.UtcNow.AddDays(-rnd.Next(0, 20)).AddHours(-rnd.Next(0, 10));
            var o = new WorkOrder { Number = $"WO-{1001 + i}", CustomerId = customers[rnd.Next(6)].Id, Category = cat,
                Description = issues[cat][rnd.Next(3)], Priority = (Priority)rnd.Next(0, 4), Status = st, CreatedAt = created };
            o.Events.Add(new OrderEvent { Text = "Request received", By = "system", At = created });
            if (st != OrderStatus.Open)
            {
                var t = techs.First(x => x.Skill == cat);
                o.TechnicianId = t.Id; o.ScheduledAt = created.AddDays(1);
                o.Events.Add(new OrderEvent { Text = $"Assigned to {t.Name}", By = "system", At = created.AddHours(2) });
            }
            if (st is OrderStatus.InProgress or OrderStatus.Completed or OrderStatus.Closed) o.Events.Add(new OrderEvent { Text = "Work started", By = "system", At = created.AddDays(1) });
            if (st is OrderStatus.Completed or OrderStatus.Closed)
            {
                o.LaborCost = rnd.Next(2, 8) * 100;
                var p = parts[rnd.Next(parts.Length)];
                o.Parts.Add(new WorkOrderPart { PartId = p.Id, Qty = rnd.Next(1, 3), UnitPrice = p.UnitPrice });
                o.Events.Add(new OrderEvent { Text = "Work completed", By = "system", At = created.AddDays(1).AddHours(3) });
            }
            if (st == OrderStatus.Closed) { o.SignedBy = "Customer representative"; o.ClosedAt = created.AddDays(1).AddHours(4); o.Events.Add(new OrderEvent { Text = "Customer signed, order closed", By = "system", At = o.ClosedAt.Value }); }
            db.Orders.Add(o);
        }
        await db.SaveChangesAsync();
    }
}

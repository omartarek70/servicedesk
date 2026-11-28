namespace ServiceDesk.Api.Models;

public enum OrderStatus { Open, Assigned, InProgress, Completed, Closed, Cancelled }
public enum Priority { Low, Normal, High, Urgent }

public class User { public int Id { get; set; } public string Email { get; set; } = ""; public string FullName { get; set; } = ""; public string PasswordHash { get; set; } = ""; public string Role { get; set; } = "Dispatcher"; public int? TechnicianId { get; set; } }
public class Customer { public int Id { get; set; } public string Name { get; set; } = ""; public string Phone { get; set; } = ""; public string Address { get; set; } = ""; }
public class Technician { public int Id { get; set; } public string Name { get; set; } = ""; public string Skill { get; set; } = "AC"; public string Phone { get; set; } = ""; public bool Active { get; set; } = true; }
public class Part { public int Id { get; set; } public string Sku { get; set; } = ""; public string Name { get; set; } = ""; public int Stock { get; set; } public decimal UnitPrice { get; set; } public int ReorderLevel { get; set; } = 5; }

public class WorkOrder
{
    public int Id { get; set; }
    public string Number { get; set; } = "";
    public int CustomerId { get; set; } public Customer? Customer { get; set; }
    public string Category { get; set; } = "AC"; // AC, Elevator, Appliance, Home
    public string Description { get; set; } = "";
    public Priority Priority { get; set; } = Priority.Normal;
    public OrderStatus Status { get; set; } = OrderStatus.Open;
    public int? TechnicianId { get; set; } public Technician? Technician { get; set; }
    public DateTime? ScheduledAt { get; set; }
    public decimal LaborCost { get; set; }
    public string? SignedBy { get; set; }
    public string? SignatureData { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ClosedAt { get; set; }
    public List<WorkOrderPart> Parts { get; set; } = new();
    public List<OrderEvent> Events { get; set; } = new();
}
public class WorkOrderPart { public int Id { get; set; } public int WorkOrderId { get; set; } public int PartId { get; set; } public Part? Part { get; set; } public int Qty { get; set; } public decimal UnitPrice { get; set; } }
public class OrderEvent { public int Id { get; set; } public int WorkOrderId { get; set; } public string Text { get; set; } = ""; public string By { get; set; } = ""; public DateTime At { get; set; } = DateTime.UtcNow; }

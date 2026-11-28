using Microsoft.EntityFrameworkCore;
using ServiceDesk.Api.Models;
namespace ServiceDesk.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> o) : DbContext(o)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Technician> Technicians => Set<Technician>();
    public DbSet<Part> Parts => Set<Part>();
    public DbSet<WorkOrder> Orders => Set<WorkOrder>();
    public DbSet<WorkOrderPart> OrderParts => Set<WorkOrderPart>();
    public DbSet<OrderEvent> Events => Set<OrderEvent>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>().HasIndex(u => u.Email).IsUnique();
        b.Entity<WorkOrder>().HasIndex(u => u.Number).IsUnique();
        b.Entity<WorkOrder>().Property(x => x.Status).HasConversion<string>();
        b.Entity<WorkOrder>().Property(x => x.Priority).HasConversion<string>();
        b.Entity<WorkOrder>().Property(x => x.LaborCost).HasPrecision(18, 2);
        b.Entity<Part>().Property(x => x.UnitPrice).HasPrecision(18, 2);
        b.Entity<WorkOrderPart>().Property(x => x.UnitPrice).HasPrecision(18, 2);
        b.Entity<WorkOrder>().HasMany(x => x.Parts).WithOne().HasForeignKey(x => x.WorkOrderId);
        b.Entity<WorkOrder>().HasMany(x => x.Events).WithOne().HasForeignKey(x => x.WorkOrderId);
    }
}

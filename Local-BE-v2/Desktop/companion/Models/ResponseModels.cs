namespace Nexus.Agent.Models;
public class GlobalResponse<T>
{
    public bool success { get; set; } = false;
    public string msg { get; set; } = string.Empty;
    public T? data { get; set; }
}
public class GlobalResponse : GlobalResponse<object> { }
package ab.tienda_online.dtos;

public class PasswordRequest {
    private String actualPassword;
    private String nuevaPassword;

    // Getters y Setters
    public String getActualPassword() { return actualPassword; }
    public void setActualPassword(String actualPassword) { this.actualPassword = actualPassword; }
    public String getNuevaPassword() { return nuevaPassword; }
    public void setNuevaPassword(String nuevaPassword) { this.nuevaPassword = nuevaPassword; }
}
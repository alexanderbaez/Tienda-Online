package ab.tienda_online.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "usuarios")
@Data
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nombre;

    @Column(length = 100)
    private String apellido;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(length = 255)
    private String direccion;

    private String password;

    @Column(length = 20)
    private String telefono;

    @Column(name = "fecha_creacion")
    private LocalDateTime fechaCreacion;

    private Boolean enabled;

    // NUEVO: Este token se enviará por correo
    @Column(name = "token_verificacion")
    private String tokenVerificacion;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "usuarios_roles",
            joinColumns = @JoinColumn(name = "usuario_id"),
            inverseJoinColumns = @JoinColumn(name = "rol_id")
    )
    private List<Rol> roles = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        this.fechaCreacion = LocalDateTime.now();
        // Al registrarse, la cuenta empieza deshabilitada (false)
        // para obligar a verificar el correo.
        if (this.enabled == null) this.enabled = false;
    }
}
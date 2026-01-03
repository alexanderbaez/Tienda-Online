package ab.tienda_online.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List; // Importante agregar este
import com.fasterxml.jackson.annotation.JsonIgnore; // Para evitar bucles infinitos en el JSON

@Entity
@Table(name = "usuarios")
@Data
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nombre;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String password;

    private String telefono;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_rol")
    private Rol rol;

    // --- NUEVA RELACIÓN ---
    // cascade = CascadeType.ALL: Si borras el usuario, borra sus pedidos.
    // orphanRemoval = true: Si quitas un pedido de la lista, se borra de la DB.
    // @JsonIgnore: Evita que al pedir un usuario se carguen todos sus pedidos (lo cual daría error de recursión)
    @OneToMany(mappedBy = "usuario", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<Pedido> pedidos;

    private LocalDateTime fechaCreacion;

    @PrePersist
    protected void onCreate(){
        fechaCreacion = LocalDateTime.now();
    }
}
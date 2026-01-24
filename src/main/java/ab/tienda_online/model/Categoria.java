package ab.tienda_online.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import java.util.List;

@Entity
@Table(name = "categorias")
@Data
public class Categoria {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String nombre;

    @Column(unique = true)
    private String slug;

    private String descripcion;

    @Column(name = "imagen_url")
    private String imagenUrl;

    private Boolean activo = true;

    @OneToMany(mappedBy = "categoria")
    @JsonIgnore
    private List<Producto> productos;

    @PrePersist
    protected void onCreate() {
        if (this.activo == null) this.activo = true;
        if (this.slug == null && this.nombre != null) {
            this.slug = generarSlug(this.nombre);
        }
    }

    private String generarSlug(String nombre) {
        return nombre.toLowerCase()
                .replace(" ", "-")
                .replaceAll("[^a-z0-9-]", "");
    }
}
package ab.tienda_online.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "productos")
@Data
public class Producto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nombre;

    @Column(unique = true) // El slug debe ser único para las URLs
    private String slug;

    @Column(columnDefinition = "TEXT")
    private String descripcion;

    private BigDecimal precio;
    private Integer stock;

    @Column(name = "imagen_url")
    private String imagenUrl;

    @Column(nullable = false)
    private Boolean activo = true;

    @Column(nullable = false)
    private Boolean destacado = false;

    @Column(name = "fecha_creacion", updatable = false) // La fecha de creación no debe cambiar al editar
    private LocalDateTime fechaCreacion;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_categoria", nullable = false)
    private Categoria categoria;

    // Dentro de la clase Producto.java

    @OneToMany(mappedBy = "producto", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ProductoImagen> imagenes = new ArrayList<>();

    // Se ejecuta antes de insertar un nuevo registro
    @PrePersist
    protected void onCreate() {
        this.fechaCreacion = LocalDateTime.now();
        validarValoresDefecto();
    }

    // Se ejecuta antes de actualizar un registro existente
    @PreUpdate
    protected void onUpdate() {
        validarValoresDefecto();
    }

    /**
     * Centralizamos la lógica de validación para evitar duplicidad
     * y asegurar que los campos nunca sean NULL.
     */
    private void validarValoresDefecto() {
        if (this.activo == null) this.activo = true;
        if (this.destacado == null) this.destacado = false;

        // Siempre generamos o actualizamos el slug basado en el nombre actual
        if (this.nombre != null) {
            this.slug = generarSlug(this.nombre);
        }
    }

    private String generarSlug(String nombre) {
        return nombre.toLowerCase()
                .trim()
                .replace(" ", "-")
                .replaceAll("[^a-z0-9-]", "") // Elimina caracteres especiales
                .replaceAll("-+", "-");       // Evita guiones dobles (--)
    }
}
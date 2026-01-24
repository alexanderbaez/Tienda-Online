package ab.tienda_online.controller;

import ab.tienda_online.model.Producto;
import ab.tienda_online.services.interfaces.ProductService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/productos")
@CrossOrigin(origins = "*")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public List<Producto> getAll(){
        return productService.findAll();
    }

    @GetMapping("/activos")
    public List<Producto> getActivos(){
        return productService.getActivos();
    }

    @GetMapping("/destacados")
    public ResponseEntity<List<Producto>> listarDestacados() {
        return ResponseEntity.ok(productService.getDestacados());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Producto> getById(@PathVariable Long id){
        Producto producto = productService.findById(id);
        return producto != null ? ResponseEntity.ok(producto) : ResponseEntity.notFound().build();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public Producto create(@RequestBody Producto producto){
        return productService.save(producto);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Producto> update(@PathVariable Long id, @RequestBody Producto productoDetails) {
        return ResponseEntity.ok(productService.update(id, productoDetails));
    }

    // --- NUEVO ENDPOINT PARA LA GALERÍA ---
    @PutMapping("/{id}/galeria")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> actualizarGaleria(@PathVariable Long id, @RequestBody List<String> urls) {
        // Delegamos la lógica al servicio para mantener el controlador limpio
        productService.actualizarGaleria(id, urls);
        return ResponseEntity.ok().body("{\"message\": \"Galería actualizada correctamente\"}");
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminarProducto(@PathVariable Long id) {
        productService.delete(id);
        return ResponseEntity.ok().body("{\"message\": \"Estado del producto actualizado\"}");
    }

    @GetMapping("/buscar")
    public List<Producto> buscar(@RequestParam String nombre) {
        return productService.buscarPorNombre(nombre);
    }

    @GetMapping("/categoria/{id}")
    public List<Producto> listarPorCategoria(@PathVariable Long id) {
        return productService.listarPorCategoria(id);
    }

    @DeleteMapping("/{id}/definitivo")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> eliminarDefinitivamente(@PathVariable Long id) {
        productService.deleteHard(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/similares")
    public ResponseEntity<List<Producto>> getSimilares(@PathVariable Long id) {
        return ResponseEntity.ok(productService.obtenerSimilares(id));
    }
}
package ab.tienda_online.controller;

import ab.tienda_online.model.Producto;
import ab.tienda_online.services.interfaces.ProductService;
import org.springframework.http.ResponseEntity;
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

    @GetMapping("/{id}")
    public ResponseEntity<Producto> getById(@PathVariable Long id){
        Producto producto = productService.findById(id);
        return producto !=null
                ?ResponseEntity.ok(producto)
                : ResponseEntity.notFound().build();
    }

    @PostMapping
    public Producto create(@RequestBody Producto producto){
        return productService.save(producto);
    }

    // 3. ACTUALIZAR PRODUCTO (Importante para el botón Editar)
    @PutMapping("/{id}")
    public ResponseEntity<Producto> update(@PathVariable Long id, @RequestBody Producto productoDetails) {
        try {
            Producto productoActualizado = productService.update(id, productoDetails);
            return ResponseEntity.ok(productoActualizado);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // 4. ELIMINAR PRODUCTO (Importante para el botón Borrar)
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        try {
            productService.delete(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            // Si el producto está en un pedido, esto podría fallar
            return ResponseEntity.badRequest().build();
        }
    }
    // Endpoint para buscar: /api/productos/buscar?nombre=iphone
    @GetMapping("/buscar")
    public List<Producto> buscar(@RequestParam String nombre) {
        return productService.buscarPorNombre(nombre);
    }

    // Endpoint por categoría: /api/productos/categoria/2
    @GetMapping("/categoria/{id}")
    public List<Producto> listarPorCategoria(@PathVariable Long id) {
        return productService.listarPorCategoria(id);
    }

    // Endpoint solo activos
    @GetMapping("/activos")
    public List<Producto> listarActivos() {
        return productService.listarActivos();
    }
}

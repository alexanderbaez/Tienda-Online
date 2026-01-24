package ab.tienda_online.controller;

import ab.tienda_online.model.Carrito;
import ab.tienda_online.model.Pedido;
import ab.tienda_online.services.interfaces.CarritoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/carrito")
@CrossOrigin(origins = "*")
public class CarritoController {

    private final CarritoService carritoService;

    public CarritoController(CarritoService carritoService) {
        this.carritoService = carritoService;
    }

    // Ver carrito: GET http://localhost:8080/api/carrito/5
    @GetMapping("/{usuarioId}")
    public ResponseEntity<Carrito> getCarrito(@PathVariable Long usuarioId) {
        return ResponseEntity.ok(carritoService.obtenerOCrearCarrito(usuarioId));
    }

    // Agregar: POST http://localhost:8080/api/carrito/5/agregar?productoId=1&cantidad=2
    @PostMapping("/{usuarioId}/agregar")
    public ResponseEntity<Carrito> agregar(@PathVariable Long usuarioId,
                                           @RequestParam Long productoId,
                                           @RequestParam Integer cantidad) {
        return ResponseEntity.ok(carritoService.agregarProducto(usuarioId, productoId, cantidad));
    }

    // COMPRAR: POST http://localhost:8080/api/carrito/5/checkout
    @PostMapping("/{usuarioId}/checkout")
    public ResponseEntity<?> finalizarCompra(@PathVariable Long usuarioId) {
        try {
            Pedido pedido = carritoService.convertirCarritoEnPedido(usuarioId);
            return ResponseEntity.ok(pedido);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Vaciar carrito
    @DeleteMapping("/{usuarioId}/limpiar")
    public ResponseEntity<Void> limpiar(@PathVariable Long usuarioId) {
        carritoService.limpiarCarrito(usuarioId);
        return ResponseEntity.ok().build();
    }

    // Eliminar un producto específico: DELETE http://localhost:8080/api/carrito/5/eliminar/10
    @DeleteMapping("/{usuarioId}/eliminar/{productoId}")
    public ResponseEntity<Carrito> eliminarProducto(@PathVariable Long usuarioId,
                                                    @PathVariable Long productoId) {
        return ResponseEntity.ok(carritoService.eliminarProducto(usuarioId, productoId));
    }
}
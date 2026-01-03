package ab.tienda_online.controller;

import ab.tienda_online.model.Pedido;
import ab.tienda_online.services.interfaces.PedidoReporteService;
import ab.tienda_online.services.interfaces.PedidoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pedidos")
@CrossOrigin(origins = "*")
public class PedidoController {

    private final PedidoService pedidoService;

    @Autowired
    private PedidoReporteService pedidoReporteService;

    public PedidoController(PedidoService pedidoService){
        this.pedidoService = pedidoService;
    }

    @PostMapping
    public ResponseEntity<?> crear(@RequestBody Pedido pedido) {
        try {
            // CORRECCIÓN: Usamos createPedido para que se ejecute la lógica de stock y total
            Pedido nuevoPedido = pedidoService.createPedido(pedido);
            return new ResponseEntity<>(nuevoPedido, HttpStatus.CREATED);
        } catch (RuntimeException e) {
            // Captura errores de "Stock insuficiente" o "Usuario no encontrado"
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error interno en el servidor");
        }
    }

    @GetMapping("/usuario/{usuarioId}")
    public List<Pedido> listarPorUsuario(@PathVariable Long usuarioId){
        return pedidoService.listarPedidoPorUsuario(usuarioId);
    }

    @GetMapping
    public List<Pedido> listarTodos() {
        return pedidoService.obtenerTodosLosPedidos();
    }

    @PutMapping("/{id}/estado")
    public ResponseEntity<Pedido> actualizarEstado(
            @PathVariable Long id,
            @RequestParam String nuevoEstado) {
        Pedido pedidoActualizado = pedidoService.actualizarEstado(id, nuevoEstado);
        return ResponseEntity.ok(pedidoActualizado);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Pedido> getById(@PathVariable Long id){
        Pedido pedido = pedidoService.obtenerPorId(id);
        return pedido != null
                ? ResponseEntity.ok(pedido)
                : ResponseEntity.notFound().build();
    }

    @PostMapping("/reporte/pdf")
    public ResponseEntity<byte[]> descargarReporte(@RequestBody List<Pedido> pedidosFiltrados) {
        byte[] pdf = pedidoReporteService.generarReportePedidos(pedidosFiltrados);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "reporte-ventas.pdf");
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    // DELETE para eliminar un pedido: http://localhost:8080/api/pedidos/1
    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminar(@PathVariable Long id) {
        try {
            pedidoService.eliminarPedido(id);
            return ResponseEntity.ok().body("Pedido eliminado correctamente");
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error al eliminar el pedido");
        }
    }
}
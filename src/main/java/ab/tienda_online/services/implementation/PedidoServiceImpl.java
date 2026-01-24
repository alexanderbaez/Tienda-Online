package ab.tienda_online.services.implementation;

import ab.tienda_online.model.*;
import ab.tienda_online.repository.PedidoRepository;
import ab.tienda_online.repository.ProductRepository;
import ab.tienda_online.repository.UsuarioRepository;
import ab.tienda_online.services.interfaces.PedidoService;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class PedidoServiceImpl implements PedidoService {

    private final PedidoRepository pedidoRepository;
    private final ProductRepository productRepository;
    private final UsuarioRepository usuarioRepository;

    @Autowired
    private EmailService emailService; // Inyectamos el servicio de correo

    public PedidoServiceImpl(PedidoRepository pedidoRepository, ProductRepository productRepository, UsuarioRepository usuarioRepository){
        this.pedidoRepository = pedidoRepository;
        this.productRepository = productRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    @Transactional
    public Pedido createPedido(Pedido pedido) {
        // 1. Validar Usuario
        Usuario usuarioExistente = usuarioRepository.findById(pedido.getUsuario().getId())
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
        pedido.setUsuario(usuarioExistente);

        // 2. Estado inicial
        if (pedido.getEstado() == null) {
            pedido.setEstado("PENDIENTE");
        }

        BigDecimal total = BigDecimal.ZERO;

        // 3. Procesar detalles y Stock
        for (PedidoDetalle detalle : pedido.getDetalles()) {
            Producto producto = productRepository.findById(detalle.getProducto().getId())
                    .orElseThrow(() -> new RuntimeException("Producto no encontrado"));

            if (producto.getStock() < detalle.getCantidad()) {
                throw new RuntimeException("Stock insuficiente para: " + producto.getNombre());
            }

            producto.setStock(producto.getStock() - detalle.getCantidad());
            productRepository.save(producto);

            detalle.setPedido(pedido);
            detalle.setPrecioUnitario(producto.getPrecio());
            detalle.setProducto(producto);

            BigDecimal subtotal = producto.getPrecio().multiply(new BigDecimal(detalle.getCantidad()));
            total = total.add(subtotal);
        }

        pedido.setTotal(total);

        // 4. Guardar pedido en DB
        Pedido pedidoGuardado = pedidoRepository.save(pedido);

        // 5. ENVIAR EMAIL DE CONFIRMACIÓN
        try {
            emailService.enviarInformeCompra(pedidoGuardado);
        } catch (Exception e) {
            System.err.println("Error al enviar correo de compra: " + e.getMessage());
            // No lanzamos excepción para no cancelar la transacción si el email falla
        }

        return pedidoGuardado;
    }

    @Override
    public List<Pedido> listarPedidoPorUsuario(Long usuarioId) {
        return pedidoRepository.findByUsuarioId(usuarioId);
    }

    @Override
    public List<Pedido> obtenerTodosLosPedidos() {
        return pedidoRepository.findAll();
    }

    @Override
    public Pedido obtenerPorId(Long id) {
        return pedidoRepository.findById(id).orElse(null);
    }

    @Override
    @Transactional
    public Pedido actualizarEstado(Long id, String nuevoEstado) {
        Pedido pedido = pedidoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pedido no encontrado"));

        if ("CANCELADO".equalsIgnoreCase(nuevoEstado) && !"CANCELADO".equals(pedido.getEstado())) {
            reponerStock(pedido);
        }

        pedido.setEstado(nuevoEstado.toUpperCase());
        return pedidoRepository.save(pedido);
    }

    private void reponerStock(Pedido pedido) {
        for (PedidoDetalle detalle : pedido.getDetalles()) {
            Producto producto = detalle.getProducto();
            if (producto != null) {
                producto.setStock(producto.getStock() + detalle.getCantidad());
                productRepository.save(producto);
            }
        }
    }

    @Override
    public Pedido save(Pedido pedido) {
        if (pedido.getDetalles() != null) {
            pedido.getDetalles().forEach(detalle -> detalle.setPedido(pedido));
        }
        return pedidoRepository.save(pedido);
    }

    @Override
    @Transactional
    public void eliminarPedido(Long id) {
        Pedido pedido = pedidoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("El pedido no existe"));
        pedidoRepository.delete(pedido);
    }
}
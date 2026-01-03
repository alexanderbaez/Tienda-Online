package ab.tienda_online.services.interfaces;

import ab.tienda_online.model.Pedido;

import java.util.List;

public interface PedidoReporteService {

    byte[] generarReportePedidos(List<Pedido> pedidos);
}

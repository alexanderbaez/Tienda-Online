package ab.tienda_online.services.implementation;

import ab.tienda_online.model.Pedido;
import ab.tienda_online.services.interfaces.PedidoReporteService;
import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.util.List;

@Service
public class PedidoReporteServiceImpl implements PedidoReporteService {

    @Override
    public byte[] generarReportePedidos(List<Pedido> pedidos) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        // 1. Creamos el documento (Tamaño A4)
        Document documento = new Document(PageSize.A4);

        try {
            PdfWriter.getInstance(documento, out);
            documento.open();

            // 2. Título
            Font fuenteTitulo = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18);
            Paragraph titulo = new Paragraph("TECHSTORE - REPORTE DE VENTAS", fuenteTitulo);
            titulo.setAlignment(Element.ALIGN_CENTER);
            titulo.setSpacingAfter(20);
            documento.add(titulo);

            // 3. Configuración de la Tabla
            PdfPTable tabla = new PdfPTable(5);
            tabla.setWidthPercentage(100);
            tabla.setWidths(new float[]{1.0f, 2.5f, 3.5f, 2.0f, 2.0f});

            // Cabeceras de la tabla
            String[] cabeceras = {"ID", "Fecha", "Cliente", "Estado", "Total"};
            for (String h : cabeceras) {
                PdfPCell cell = new PdfPCell(new Paragraph(h, FontFactory.getFont(FontFactory.HELVETICA_BOLD)));
                cell.setHorizontalAlignment(Element.ALIGN_CENTER);
                cell.setPadding(5);
                cell.setBackgroundColor(java.awt.Color.LIGHT_GRAY);
                tabla.addCell(cell);
            }

            // 4. Cargar datos y calcular total
            BigDecimal granTotal = BigDecimal.ZERO;

            for (Pedido p : pedidos) {
                tabla.addCell(p.getId() != null ? String.valueOf(p.getId()) : "N/A");
                tabla.addCell(p.getFechaPedido() != null ? p.getFechaPedido().toString() : "N/A");
                tabla.addCell(p.getUsuario() != null ? p.getUsuario().getNombre() : "Anónimo");
                tabla.addCell(p.getEstado() != null ? p.getEstado() : "S/E");

                BigDecimal valorPedido = (p.getTotal() != null) ? p.getTotal() : BigDecimal.ZERO;
                tabla.addCell("$" + String.format("%.2f", valorPedido));

                granTotal = granTotal.add(valorPedido);
            }

            documento.add(tabla);

            // 5. Gran Total al final
            Paragraph totalFinal = new Paragraph("\nTOTAL RECAUDADO: $" + String.format("%.2f", granTotal),
                    FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14));
            totalFinal.setAlignment(Element.ALIGN_RIGHT);
            documento.add(totalFinal);

            documento.close(); // Muy importante cerrar el documento

        } catch (Exception e) {
            e.printStackTrace(); // Para ver errores en la consola de IntelliJ
        }

        return out.toByteArray();
    }
}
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
        Document documento = new Document(PageSize.A4);

        try {
            PdfWriter.getInstance(documento, out);
            documento.open();

            // 1. Título
            Font fuenteTitulo = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18);
            Paragraph titulo = new Paragraph("TECHSTORE - REPORTE DE VENTAS", fuenteTitulo);
            titulo.setAlignment(Element.ALIGN_CENTER);
            titulo.setSpacingAfter(20);
            documento.add(titulo);

            // 2. Configuración de la Tabla (5 columnas)
            PdfPTable tabla = new PdfPTable(5);
            tabla.setWidthPercentage(100);
            tabla.setWidths(new float[]{1.0f, 2.5f, 3.5f, 2.0f, 2.0f});

            String[] cabeceras = {"ID", "Fecha", "Cliente", "Estado", "Total"};
            for (String h : cabeceras) {
                PdfPCell cell = new PdfPCell(new Paragraph(h, FontFactory.getFont(FontFactory.HELVETICA_BOLD)));
                cell.setHorizontalAlignment(Element.ALIGN_CENTER);
                cell.setPadding(5);
                cell.setBackgroundColor(java.awt.Color.LIGHT_GRAY);
                tabla.addCell(cell);
            }

            // 3. Cargar datos
            BigDecimal granTotal = BigDecimal.ZERO;

            for (Pedido p : pedidos) {
                tabla.addCell(p.getId() != null ? String.valueOf(p.getId()) : "N/A");
                tabla.addCell(p.getFechaPedido() != null ? p.getFechaPedido().toString() : "N/A");

                // --- CAMBIO AQUÍ: Usamos Email o Nombre en lugar de Username ---
                if (p.getUsuario() != null) {
                    String clienteInfo = p.getUsuario().getNombre() + " " + p.getUsuario().getApellido();
                    // Si el nombre está vacío, usamos el email
                    if(clienteInfo.trim().isEmpty()) clienteInfo = p.getUsuario().getEmail();
                    tabla.addCell(clienteInfo);
                } else {
                    tabla.addCell("Anónimo");
                }

                tabla.addCell(p.getEstado() != null ? p.getEstado() : "S/E");

                BigDecimal valorPedido = (p.getTotal() != null) ? p.getTotal() : BigDecimal.ZERO;
                tabla.addCell("$" + String.format("%.2f", valorPedido));

                granTotal = granTotal.add(valorPedido);
            }

            documento.add(tabla);

            // 4. Gran Total al final
            Paragraph totalFinal = new Paragraph("\nTOTAL RECAUDADO: $" + String.format("%.2f", granTotal),
                    FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14));
            totalFinal.setAlignment(Element.ALIGN_RIGHT);
            documento.add(totalFinal);

            documento.close();

        } catch (Exception e) {
            e.printStackTrace();
        }

        return out.toByteArray();
    }
}
package ab.tienda_online.services.implementation;

import ab.tienda_online.model.Pedido;
import ab.tienda_online.model.PedidoDetalle;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender mailSender;

    private final String nombreTienda = "Alexander Báez - Tienda Online";
    private final String colorPrincipal = "#007bff";

    // NUEVO MÉTODO: Informe de Compra
    public void enviarInformeCompra(Pedido pedido) throws MessagingException {
        MimeMessage mimeMessage = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, "utf-8");

        StringBuilder detalleProductos = new StringBuilder();
        for (PedidoDetalle detalle : pedido.getDetalles()) {
            BigDecimal subtotal = detalle.getPrecioUnitario().multiply(new BigDecimal(detalle.getCantidad()));
            detalleProductos.append("<tr>")
                    .append("<td style='padding: 10px; border-bottom: 1px solid #eee;'>").append(detalle.getProducto().getNombre()).append("</td>")
                    .append("<td style='padding: 10px; border-bottom: 1px solid #eee; text-align: center;'>").append(detalle.getCantidad()).append("</td>")
                    .append("<td style='padding: 10px; border-bottom: 1px solid #eee; text-align: right;'>$").append(subtotal).append("</td>")
                    .append("</tr>");
        }

        String htmlMsg = "<div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; border-radius: 10px; overflow: hidden;'>" +
                "  <div style='background-color: " + colorPrincipal + "; padding: 20px; text-align: center; color: white;'>" +
                "    <h1 style='margin: 0;'>¡Confirmación de Compra!</h1>" +
                "  </div>" +
                "  <div style='padding: 30px; color: #333; line-height: 1.6;'>" +
                "    <h2>Hola " + pedido.getUsuario().getNombre() + ",</h2>" +
                "    <p>Tu pedido <strong>#" + pedido.getId() + "</strong> ha sido procesado con éxito.</p>" +
                "    <table style='width: 100%; border-collapse: collapse; margin-top: 20px;'>" +
                "      <thead>" +
                "        <tr style='background-color: #f8f9fa;'><th>Producto</th><th>Cant.</th><th>Subtotal</th></tr>" +
                "      </thead>" +
                "      <tbody>" + detalleProductos.toString() + "</tbody>" +
                "    </table>" +
                "    <div style='text-align: right; margin-top: 20px; font-size: 18px;'><strong>Total: $" + pedido.getTotal() + "</strong></div>" +
                "  </div>" +
                "  <div style='background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #777;'>" +
                "    Gracias por confiar en <strong>" + nombreTienda + "</strong>." +
                "  </div>" +
                "</div>";

        helper.setText(htmlMsg, true);
        helper.setTo(pedido.getUsuario().getEmail());
        helper.setSubject("Tu comprobante de compra #" + pedido.getId() + " - " + nombreTienda);
        helper.setFrom("alexanderbaez146@gmail.com");

        mailSender.send(mimeMessage);
    }

    public void enviarCorreoVerificacion(String emailDestino, String token) throws MessagingException {
        MimeMessage mimeMessage = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, "utf-8");
        String url = "http://localhost:8080/api/auth/verificar?token=" + token;
        String htmlMsg = "<div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; border-radius: 10px; overflow: hidden;'>" +
                "  <div style='background-color: " + colorPrincipal + "; padding: 20px; text-align: center; color: white;'>" +
                "    <h1 style='margin: 0;'>¡Bienvenido!</h1>" +
                "  </div>" +
                "  <div style='padding: 30px; color: #333; line-height: 1.6;'>" +
                "    <p>Para comenzar a comprar, activa tu cuenta:</p>" +
                "    <div style='text-align: center; margin: 30px 0;'><a href='" + url + "' style='background-color: " + colorPrincipal + "; color: white; padding: 15px 25px; text-decoration: none; border-radius: 5px;'>Activar mi cuenta</a></div>" +
                "  </div>" +
                "</div>";
        helper.setText(htmlMsg, true);
        helper.setTo(emailDestino);
        helper.setSubject("Activa tu cuenta - " + nombreTienda);
        helper.setFrom("alexanderbaez146@gmail.com");
        mailSender.send(mimeMessage);
    }

    public void enviarCorreoRecuperacion(String emailDestino, String token) throws MessagingException {
        MimeMessage mimeMessage = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, "utf-8");
        String url = "http://localhost:63342/tienda_online/reset-password.html?token=" + token;
        String htmlMsg = "<div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; border-radius: 10px; overflow: hidden;'>" +
                "  <div style='background-color: #333; padding: 20px; text-align: center; color: white;'>" +
                "    <h1 style='margin: 0;'>Recuperar Clave</h1>" +
                "  </div>" +
                "  <div style='padding: 30px; color: #333; line-height: 1.6;'><p>Haz clic abajo para cambiar tu contraseña:</p>" +
                "    <div style='text-align: center; margin: 30px 0;'><a href='" + url + "' style='background-color: #dc3545; color: white; padding: 15px 25px; text-decoration: none; border-radius: 5px;'>Cambiar Contraseña</a></div>" +
                "  </div>" +
                "</div>";
        helper.setText(htmlMsg, true);
        helper.setTo(emailDestino);
        helper.setSubject("Recuperar Contraseña - " + nombreTienda);
        helper.setFrom("alexanderbaez146@gmail.com");
        mailSender.send(mimeMessage);
    }
}
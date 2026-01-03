document.addEventListener("DOMContentLoaded", () => {
    verificarSesionYVistas();
    cargarHistorialPedidos();
});

function verificarSesionYVistas() {
    const sesion = localStorage.getItem("usuarioSesion");
    if (!sesion) {
        Swal.fire({
            title: "Sesión requerida",
            text: "Debes iniciar sesión para ver tus pedidos.",
            icon: "warning",
            confirmButtonText: "Ir al Login"
        }).then(() => {
            window.location.href = "login.html";
        });
        return;
    }
}

async function cargarHistorialPedidos() {
    const sesion = localStorage.getItem("usuarioSesion");
    if (!sesion) return;

    const usuario = JSON.parse(sesion);
    const usuarioId = usuario.id;
    const tabla = document.getElementById("tablaPedidos");
    const mensajeVacio = document.getElementById("mensajeVacio");

    try {
        const resp = await fetch(`http://localhost:8080/api/pedidos/usuario/${usuarioId}`);

        if (!resp.ok) throw new Error("Error en la respuesta");

        const pedidos = await resp.json();

        if (pedidos.length === 0) {
            mensajeVacio.classList.remove("d-none");
            tabla.innerHTML = "";
            return;
        }

        mensajeVacio.classList.add("d-none");
        tabla.innerHTML = "";

        pedidos.forEach(pedido => {
            const fecha = new Date(pedido.fechaPedido).toLocaleDateString() + " " + new Date(pedido.fechaPedido).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

            // Resumen de productos para la tabla (máximo 2 visibles)
            let productosResumen = pedido.detalles.slice(0, 2).map(d =>
                `${d.producto.nombre} (x${d.cantidad})`
            ).join(", ");
            if(pedido.detalles.length > 2) productosResumen += "...";

            tabla.innerHTML += `
                <tr>
                    <td><strong>#${pedido.id}</strong></td>
                    <td>${fecha}</td>
                    <td><small class="text-muted">${productosResumen}</small></td>
                    <td class="fw-bold text-success">$${pedido.total.toFixed(2)}</td>
                    <td>
                        <span class="badge ${getBadgeClass(pedido.estado)}">
                            ${pedido.estado}
                        </span>
                    </td>
                    <td class="text-center">
                        <button class="btn btn-sm btn-outline-primary" onclick="verDetallePedido(${pedido.id})">
                            <i class="bi bi-eye-fill"></i> Detalles
                        </button>
                    </td>
                </tr>
            `;
        });

    } catch (error) {
        console.error("Error:", error);
        tabla.innerHTML = `<tr><td colspan="6" class="text-center text-danger">No se pudo conectar con el servidor</td></tr>`;
    }
}

async function verDetallePedido(pedidoId) {
    try {
        const resp = await fetch(`http://localhost:8080/api/pedidos/${pedidoId}`);
        if (!resp.ok) throw new Error("No se pudo obtener el detalle");

        const pedido = await resp.json();
        const listaDetalle = document.getElementById("listaProductosDetalle");
        const totalDetalle = document.getElementById("totalPedidoDetalle");

        listaDetalle.innerHTML = "";
        pedido.detalles.forEach(d => {
            listaDetalle.innerHTML += `
                <div class="list-group-item d-flex justify-content-between align-items-center border-0 px-0">
                    <div>
                        <h6 class="mb-0">${d.producto.nombre}</h6>
                        <small class="text-muted">Precio: $${d.precioUnitario.toFixed(2)} x ${d.cantidad}</small>
                    </div>
                    <span class="fw-bold">$${(d.precioUnitario * d.cantidad).toFixed(2)}</span>
                </div>
            `;
        });

        totalDetalle.innerText = `$${pedido.total.toFixed(2)}`;

        // Abrir el modal de Bootstrap
        const miModal = new bootstrap.Modal(document.getElementById('modalDetallePedido'));
        miModal.show();

    } catch (error) {
        Swal.fire("Error", "No se pudo cargar el detalle del pedido", "error");
    }
}

function getBadgeClass(estado) {
    switch(estado) {
        case 'PENDIENTE': return 'bg-warning text-dark';
        case 'PAGADO': return 'bg-success';
        case 'ENVIADO': return 'bg-info text-dark';
        case 'CANCELADO': return 'bg-danger';
        default: return 'bg-secondary';
    }
}
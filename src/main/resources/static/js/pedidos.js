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
    const token = localStorage.getItem("token"); // IMPORTANTE: Recuperamos el token

    if (!sesion || !token) return;

    const usuario = JSON.parse(sesion);
    const usuarioId = usuario.id;
    const tabla = document.getElementById("tablaPedidos");
    const mensajeVacio = document.getElementById("mensajeVacio");

    // Mostrar un spinner o mensaje de carga inicial
    if(tabla) tabla.innerHTML = `<tr><td colspan="6" class="text-center">Cargando pedidos...</td></tr>`;

    try {
        // Añadimos el Header de Authorization para que Spring Security nos deje pasar
        const resp = await fetch(`http://localhost:8080/api/pedidos/usuario/${usuarioId}`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        if (!resp.ok) {
            if (resp.status === 403) throw new Error("Acceso denegado: Tu sesión expiró o no tienes permisos.");
            if (resp.status === 404) throw new Error("La ruta de pedidos no existe en el servidor.");
            throw new Error("Error en la respuesta del servidor");
        }

        const pedidos = await resp.json();

        if (!pedidos || pedidos.length === 0) {
            if(mensajeVacio) mensajeVacio.classList.remove("d-none");
            if(tabla) tabla.innerHTML = "";
            return;
        }

        if(mensajeVacio) mensajeVacio.classList.add("d-none");
        if(tabla) {
            tabla.innerHTML = "";
            pedidos.forEach(pedido => {
                const fecha = new Date(pedido.fechaPedido).toLocaleDateString() + " " +
                    new Date(pedido.fechaPedido).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

                // Resumen de productos
                let productosResumen = "Sin productos";
                if (pedido.detalles && pedido.detalles.length > 0) {
                    productosResumen = pedido.detalles.slice(0, 2).map(d =>
                        `${d.producto.nombre} (x${d.cantidad})`
                    ).join(", ");
                    if(pedido.detalles.length > 2) productosResumen += "...";
                }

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
        }

    } catch (error) {
        console.error("Error detallado:", error);
        if(tabla) {
            tabla.innerHTML = `<tr><td colspan="6" class="text-center text-danger">${error.message}</td></tr>`;
        }
    }
}

async function verDetallePedido(pedidoId) {
    const token = localStorage.getItem("token");
    try {
        const resp = await fetch(`http://localhost:8080/api/pedidos/${pedidoId}`, {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (!resp.ok) throw new Error("No se pudo obtener el detalle");

        const pedido = await resp.json();
        const listaDetalle = document.getElementById("listaProductosDetalle");
        const totalDetalle = document.getElementById("totalPedidoDetalle");

        if(listaDetalle) {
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
        }

        if(totalDetalle) totalDetalle.innerText = `$${pedido.total.toFixed(2)}`;

        // Abrir el modal de Bootstrap
        const modalElement = document.getElementById('modalDetallePedido');
        if (modalElement) {
            const miModal = new bootstrap.Modal(modalElement);
            miModal.show();
        }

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
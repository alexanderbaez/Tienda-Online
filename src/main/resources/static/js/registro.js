document.getElementById("formRegistro").addEventListener("submit", async (e) => {
    e.preventDefault();

    const nombre = document.getElementById("nombre").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const nuevoUsuario = {
        nombre: nombre,
        email: email,
        password: password
    };

    // Mostrar un indicador de carga
    Swal.fire({
        title: 'Creando cuenta...',
        text: 'Por favor, espera un momento',
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    try {
        // CORRECCIÓN: Usando la URL de tu API en Java
        const resp = await fetch("http://localhost:8080/api/usuarios/register", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(nuevoUsuario)
        });

        if (resp.ok) {
            // Notificación profesional de Éxito
            Swal.fire({
                icon: 'success',
                title: '¡Registro Exitoso!',
                text: 'Tu cuenta ha sido creada. Ahora puedes iniciar sesión.',
                confirmButtonColor: '#198754', // Verde a juego con el diseño
                confirmButtonText: 'Ir al Login'
            }).then((result) => {
                if (result.isConfirmed) {
                    window.location.href = "login.html";
                }
            });
        } else {
            // Capturamos el mensaje de error del Backend (ej: "El email ya existe")
            const errorMsg = await resp.text();
            Swal.fire({
                icon: 'error',
                title: 'No se pudo registrar',
                text: errorMsg || 'Hubo un problema con los datos ingresados.',
                confirmButtonColor: '#d33'
            });
        }
    } catch (error) {
        console.error("Error en el registro:", error);
        Swal.fire({
            icon: 'error',
            title: 'Error de servidor',
            text: 'No se pudo conectar con el servidor. Verifica que el Backend en IntelliJ esté corriendo.',
            confirmButtonColor: '#d33'
        });
    }
});
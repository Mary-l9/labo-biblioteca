document.addEventListener("DOMContentLoaded", function () {
    let formularioLogin = document.getElementById("loginForm");
    if (formularioLogin) {
        formularioLogin.addEventListener("submit", async function (evento) {
            evento.preventDefault();

            let username = document.getElementById("username").value.trim();
            let password = document.getElementById("password").value;
            let mensaje = document.getElementById("mensajeLogin");

            try {
                let respuesta = await fetch("/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: username,
                        password: password
                    })
                });

                let datos = await respuesta.json();

                if (!respuesta.ok) {
                    mensaje.className = "alert alert-danger mt-3";
                    mensaje.textContent = datos.error;
                    return;
                }

                sessionStorage.setItem("token", datos.access_token);

                mensaje.className = "alert alert-success mt-3";
                mensaje.textContent = "¡Bienvenido, " + datos.usuario + "!";

                document.getElementById("password").value = "";

            } catch (error) {
                console.error(error);
                mensaje.className = "alert alert-danger mt-3";
                mensaje.textContent = "Error al conectar con el servidor.";
            }
        });
    }

    let formulario = document.getElementById("formPrestamo");

    if (formulario) {
        formulario.addEventListener("submit", function (evento) {
            evento.preventDefault();
            registrarPrestamo();
        });

        cargarLibros();
        cargarPrestamos();
    }
});

// AUTENTICACIÓN JWT
async function obtenerToken() {
    let token = sessionStorage.getItem("token");

    if (!token) {
        throw new Error("Primero debe iniciar sesión.");
    }

    return token;
}

// Realiza peticiones a las rutas protegidas de libros.
async function solicitarLibros(url, opciones = {}) {
    let token = sessionStorage.getItem("token");

    if (!token) {
        throw new Error("Primero debe iniciar sesión.");
    }

    let respuesta = await fetch(url, {
        ...opciones,
        headers: {
            ...opciones.headers,
            "Authorization": "Bearer " + token
        }
    });

    return respuesta;
}

// LISTAR LIBROS

// LISTAR LIBROS
async function listarLibros() {
    try {
        let respuesta = await solicitarLibros("/api/libros/");
        let data = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(data.error || "Error al listar libros");
        }

        let tabla = document.getElementById("tablaLibros");

        if (!tabla) return;

        tabla.innerHTML = "";

        for (let i = 0; i < data.length; i++) {
            let fila = tabla.insertRow();

            fila.insertCell().textContent = data[i].id;
            fila.insertCell().textContent = data[i].titulo;
            fila.insertCell().textContent = data[i].autor;
            fila.insertCell().textContent = data[i].stock_total;
            fila.insertCell().textContent = data[i].disponibles;
            fila.insertCell().textContent = data[i].prestados;

            let celda = fila.insertCell();

            let modificar = document.createElement("a");
            modificar.textContent = "Modificar";
            modificar.href = "/modificar-libro/" + data[i].id;
            modificar.className = "btn btn-warning btn-sm";

            celda.appendChild(modificar);

            let eliminar = document.createElement("button");
            eliminar.textContent = "Eliminar";
            eliminar.className = "btn btn-danger btn-sm ms-2";

            eliminar.onclick = function () {
                eliminarLibro(data[i].id);
            };

            celda.appendChild(eliminar);
        }

    } catch (error) {
        console.error(error);
        alert("Error al cargar los libros: " + error.message);
    }
}

// REGISTRAR LIBRO
async function registrarLibro() {
    console.log("1. Se ejecutó registrarLibro()");

    let titulo = document.getElementById("titulo").value.trim();
    let autor = document.getElementById("autor").value.trim();
    let stock = document.getElementById("stock").value;

    console.log("2. Datos:", titulo, autor, stock);

    if (titulo === "" || autor === "" || stock === "") {
        alert("Complete todos los campos");
        return;
    }

    stock = Number(stock);

    if (!Number.isInteger(stock) || stock < 0) {
        alert("El stock debe ser un número entero no negativo");
        return;
    }

    let libro = {
        titulo: titulo,
        autor: autor,
        stock: stock
    };

    try {
        let respuesta = await solicitarLibros("/api/libros", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(libro)
        });

        let texto = await respuesta.text();

        console.log("Código HTTP:", respuesta.status);
        console.log("Respuesta de Flask:", texto);

        let data = {};

        try {
            data = JSON.parse(texto);
        } catch (error) {
            console.error("La respuesta no es JSON");
        }

        if (!respuesta.ok) {
            throw new Error(data.error || texto || "Error desconocido");
        }

        alert(data.mensaje || "Libro registrado correctamente");

        document.getElementById("titulo").value = "";
        document.getElementById("autor").value = "";
        document.getElementById("stock").value = "";

    } catch (error) {
        console.error("Error al registrar:", error);
        alert("Error al registrar el libro: " + error.message);
    }
}

// BUSCAR LIBRO
async function buscarLibro() {
    let id = document.getElementById("idBuscar").value;
    let resultado = document.getElementById("resultadoBusqueda");

    if (id === "" || Number(id) <= 0) {
        alert("Ingrese un ID válido");
        return;
    }

    try {
        let respuesta = await solicitarLibros("/api/libros/" + id);
        let data = await respuesta.json();

        if (!respuesta.ok) {
            resultado.textContent = data.error || "Libro no encontrado";
            return;
        }

        resultado.textContent =
            "ID: " + data.id + "\n" +
            "Título: " + data.titulo + "\n" +
            "Autor: " + data.autor + "\n" +
            "Stock: " + data.stock;

    } catch (error) {
        console.error(error);
        alert("Error al consultar el libro: " + error.message);
    }
}

// CARGAR LIBRO PARA MODIFICAR
async function cargarLibroEditar() {
    let campoId = document.getElementById("editarId");

    if (!campoId) return;

    let id = campoId.value;

    try {
        let respuesta = await solicitarLibros("/api/libros/" + id);
        let data = await respuesta.json();

        if (!respuesta.ok) {
            alert(data.error || "Libro no encontrado");
            return;
        }

        document.getElementById("editarTitulo").value = data.titulo;
        document.getElementById("editarAutor").value = data.autor;
        document.getElementById("editarStock").value = data.stock;

    } catch (error) {
        console.error(error);
        alert("Error al cargar el libro");
    }
}

// MODIFICAR LIBRO
async function modificarLibro() {
    let id = document.getElementById("editarId").value;
    let titulo = document.getElementById("editarTitulo").value.trim();
    let autor = document.getElementById("editarAutor").value.trim();
    let stock = document.getElementById("editarStock").value;

    if (titulo === "" || autor === "" || stock === "") {
        alert("Complete todos los campos");
        return;
    }

    stock = Number(stock);

    if (!Number.isInteger(stock) || stock < 0) {
        alert("El stock debe ser un número entero no negativo");
        return;
    }

    let libro = {
        titulo: titulo,
        autor: autor,
        stock: stock
    };

    try {
        let respuesta = await fetch("/api/libros/" + id, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(libro)
        });

        let data = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(data.error || "No se pudo modificar el libro");
        }

        alert(data.mensaje);
        window.location.href = "/libros";

    } catch (error) {
        console.error(error);
        alert("Error al modificar el libro: " + error.message);
    }
}

// ELIMINAR LIBRO
async function eliminarLibro(id) {
    if (!confirm("¿Desea eliminar este libro?")) {
        return;
    }

    try {
        let respuesta = await fetch("/api/libros/" + id, {
            method: "DELETE"
        });

        let data = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(data.error || "No se pudo eliminar el libro");
        }

        alert(data.mensaje);
        listarLibros();

    } catch (error) {
        console.error(error);
        alert("Error al eliminar el libro: " + error.message);
    }
}

// CARGAR LIBROS DISPONIBLES PARA PRÉSTAMO
async function cargarLibros() {
    let select = document.getElementById("libro") ||
                 document.getElementById("prestamoLibro");

    if (!select) return;

    try {
        let respuesta = await solicitarLibros("/api/libros/");
        let data = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(data.error || "Error al cargar libros");
        }

        select.innerHTML = '<option value="">Seleccione un libro</option>';

        for (let i = 0; i < data.length; i++) {
            if (data[i].stock > 0) {
                let opcion = document.createElement("option");

                opcion.value = data[i].id;
                opcion.textContent =
                    data[i].titulo + " - Stock: " + data[i].stock;

                select.appendChild(opcion);
            }
        }

    } catch (error) {
        console.error(error);
        alert("Error al cargar los libros disponibles");
    }
}

// LISTAR PRÉSTAMOS PENDIENTES

// LISTAR PRÉSTAMOS PENDIENTES Y DEVUELTOS
async function cargarPrestamos() {

    let tablaPendientes = document.getElementById("tablaPrestamos");
    let tablaDevueltos = document.getElementById("tablaDevueltos");

    if (!tablaPendientes || !tablaDevueltos) return;

    try {
        let respuesta = await fetch("/api/prestamos");
        let data = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(data.error || "Error al cargar préstamos");
        }

        tablaPendientes.innerHTML = "";
        tablaDevueltos.innerHTML = "";

        let pendientes = 0;
        let devueltos = 0;

        for (let i = 0; i < data.length; i++) {

            let fila;

            if (data[i].estado === "pendiente") {

                pendientes++;

                fila = tablaPendientes.insertRow();

                fila.insertCell().textContent = data[i].id;
                fila.insertCell().textContent = data[i].libro;
                fila.insertCell().textContent = data[i].estudiante;

                let boton = document.createElement("button");
                boton.type = "button";
                boton.textContent = "Devolver";
                boton.className = "btn btn-success btn-sm";

                boton.onclick = function () {
                    devolverPrestamo(data[i].id);
                };

                fila.insertCell().appendChild(boton);

            } else if (data[i].estado === "devuelto") {

                devueltos++;

                fila = tablaDevueltos.insertRow();

                fila.insertCell().textContent = data[i].id;
                fila.insertCell().textContent = data[i].libro;
                fila.insertCell().textContent = data[i].estudiante;

                let estado = fila.insertCell();
                estado.textContent = "Devuelto";
                estado.className = "text-success fw-bold";

                fila.insertCell().textContent =
                    data[i].fecha_devolucion || "No registrada";
            }
        }

        if (pendientes === 0) {
            let fila = tablaPendientes.insertRow();
            let celda = fila.insertCell();
            celda.colSpan = 4;
            celda.textContent = "No hay préstamos pendientes";
        }

        if (devueltos === 0) {
            let fila = tablaDevueltos.insertRow();
            let celda = fila.insertCell();
            celda.colSpan = 5;
            celda.textContent = "Todavía no hay préstamos devueltos";
        }

    } catch (error) {
        console.error(error);
        alert("Error al cargar los préstamos: " + error.message);
    }
}

// REGISTRAR PRÉSTAMO
async function registrarPrestamo() {
    let select = document.getElementById("libro") ||
                 document.getElementById("prestamoLibro");

    let campo = document.getElementById("estudiante") ||
                document.getElementById("prestamoEstudiante");

    if (!select || !campo) {
        alert("No se encontraron los campos del préstamo");
        return;
    }

    let libro_id = Number(select.value);
    let estudiante = campo.value.trim();

    if (!libro_id || estudiante === "") {
        alert("Seleccione un libro y escriba el estudiante");
        return;
    }

    let prestamo = {
        libro_id: libro_id,
        estudiante: estudiante
    };

    try {
        let respuesta = await fetch("/api/prestamos", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(prestamo)
        });

        let data = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(data.error || "No se pudo registrar el préstamo");
        }

        alert(data.mensaje || "Préstamo registrado correctamente");

        campo.value = "";
        select.value = "";

        cargarLibros();
        cargarPrestamos();

    } catch (error) {
        console.error(error);
        alert("Error al registrar el préstamo: " + error.message);
    }
}

// DEVOLVER PRÉSTAMO
async function devolverPrestamo(id) {
    try {
        let respuesta = await fetch("/api/prestamos/" + id, {
            method: "PATCH"
        });

        let data = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(data.error || "No se pudo registrar la devolución");
        }

        alert(data.mensaje || "Devolución registrada correctamente");

        cargarLibros();
        cargarPrestamos();

    } catch (error) {
        console.error(error);
        alert("Error al devolver el libro: " + error.message);
    }
}
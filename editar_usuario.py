
from getpass import getpass
from werkzeug.security import generate_password_hash
from App import app, mysql

with app.app_context():
    usuario_actual = input("Usuario que deseas modificar: ").strip()

    cursor = mysql.connection.cursor()

    cursor.execute(
        "SELECT id_usuario FROM usuario WHERE username = %s",
        (usuario_actual,)
    )

    usuario = cursor.fetchone()

    if usuario is None:
        print("No existe ese usuario.")
    else:
        nuevo_username = input("Nuevo nombre de usuario: ").strip()
        nueva_password = getpass("Nueva contraseña: ")

        if not nuevo_username or not nueva_password:
            print("Los campos no pueden estar vacíos.")
        else:
            password_hash = generate_password_hash(nueva_password)

            try:
                cursor.execute("""
                    UPDATE usuario
                    SET username = %s, password_hash = %s
                    WHERE id_usuario = %s
                """, (nuevo_username, password_hash, usuario['id_usuario']))

                mysql.connection.commit()
                print("Usuario y contraseña actualizados correctamente.")

            except Exception as error:
                mysql.connection.rollback()
                print("Error al actualizar:", error)

    cursor.close()

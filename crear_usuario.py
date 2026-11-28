
from getpass import getpass
from werkzeug.security import generate_password_hash
from App import app, mysql

with app.app_context():
    username = input("Ingrese el nombre de usuario: ").strip()
    password = getpass("Ingrese la contraseña: ")

    if not username or not password:
        print("El usuario y la contraseña son obligatorios.")
    else:
        password_hash = generate_password_hash(password)

        cursor = mysql.connection.cursor()

        try:
            sql = """
                INSERT INTO usuario (username, password_hash)
                VALUES (%s, %s)
            """

            cursor.execute(sql, (username, password_hash))
            mysql.connection.commit()

            print("Usuario registrado correctamente.")

        except Exception as error:
            mysql.connection.rollback()
            print("No se pudo registrar el usuario:", error)

        finally:
            cursor.close()

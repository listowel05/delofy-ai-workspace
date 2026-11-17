from database import engine
import models

print("Dropping old database tables...")
models.Base.metadata.drop_all(bind=engine)

print("Creating new tables with the upgraded premium schema...")
models.Base.metadata.create_all(bind=engine)

print("Database successfully reset! You can now start your server.")
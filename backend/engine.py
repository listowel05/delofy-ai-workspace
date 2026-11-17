import docker
import os

def execute_workspace(workspace_dir: str) -> str:
    """Spins up a secure, disposable Docker container to run the user's code."""
    try:
        client = docker.from_env()
    except Exception:
        return "System Error: Docker is not running on the host machine."
        
    if not os.path.exists(workspace_dir):
        return "Error: Workspace is empty."

    # Look for Python files to execute
    py_files = [f for f in os.listdir(workspace_dir) if f.endswith('.py')]
    
    if py_files:
        # We will execute the first Python file found in the chat's sandbox
        target_file = py_files[0]
        
        try:
            # 1. Spin up a lightweight Python container (python:3.10-alpine)
            # 2. Mount ONLY this specific chat's folder into the container
            # 3. Restrict memory to 128MB and disable internet access for absolute security
            output = client.containers.run(
                image="python:3.10-alpine",
                command=f"timeout 10 python {target_file}", # Kills script after 10 seconds
                volumes={os.path.abspath(workspace_dir): {'bind': '/app', 'mode': 'ro'}},
                working_dir="/app",
                mem_limit="128m",
                network_disabled=True, 
                remove=True # Instantly destroys the container when finished
            )
            return output.decode('utf-8')
            
        except docker.errors.ContainerError as e:
            # If the Python script crashes (e.g., syntax error), return the crash log
            return f"Execution Crashed:\n{e.stderr.decode('utf-8') if e.stderr else str(e)}"
        except Exception as e:
            return f"Failed to execute code: {str(e)}"
            
    return "No executable Python files found in this workspace yet."
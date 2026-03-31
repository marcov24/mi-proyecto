import './App.css'
import { Notyf } from 'notyf';
import 'notyf/notyf.min.css';

function App() {

  return (
    <>
      <div className="card">
        <button
            onClick={() => {
              const notyf = new Notyf();
              const mensaje = '¡Notificación enviada con éxito!';
              notyf.success(mensaje);
              fetch('https://n8n-n8n.zqhqmv.easypanel.host/webhook-test/7c666425-ef22-4434-8786-dae12c594799', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  "authorization": "gunjop123",
                  "target": "todos"
                },
                body: JSON.stringify({ mensaje })
              });
            }}
          style={{margin: '1rem', padding: '0.5rem 1rem'}}>
          Mostrar notificación
        </button>
      </div>
    </>
  )
}

export default App

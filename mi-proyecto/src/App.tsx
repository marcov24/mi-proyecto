// import { useState } from 'react'
// import reactLogo from './assets/react.svg'
// import viteLogo from '/vite.svg'
import './App.css'
import { ChartLine } from './typeCharts/chartLine';
import { ChartColumn } from './typeCharts/chartColumn';
import { ChartSpline } from './typeCharts/chartSpline';
import { ChartArea } from './typeCharts/chartArea';
import { ChartPie } from './typeCharts/chartPie';
import { ChartBar } from './typeCharts/chartBar';
import { Charts } from './typeCharts/charts';
// import { Dashboard } from './Dashboards/dashboard';

function App() {
  // const [count, setCount] = useState(0);

  return (
    <>
      {/* <div>
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div> */}
      <h1>Vite + React + Highcharts</h1>
      <div>
        <ChartLine data={[1, 2, 3, 4, 5, 3]} />
        <ChartColumn data={[1, 2, 4, 6, 5, 3, 1]} />
        <ChartSpline data={[1, 2, 4, 6, 5, 3, 2]} />
        <ChartArea data={[1, 2, 4, 6, 5, 3, 6]} />
        <ChartPie data={[1, 2, 4, 6, 5, 3]} />
        <ChartBar data={[1, 3, 2, 4, 6, 5]} />
        <Charts data={[1, 3, 2, 4, 6, 5]} />
        {/* <Dashboard data={[1, 3, 2, 4, 6, 5]} /> */}
      </div>
      {/* <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <p>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p> */}
    </>
  )
}

export default App

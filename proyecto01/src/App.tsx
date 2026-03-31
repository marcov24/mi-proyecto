import { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';

const Turns = {
  X: 'x',
  O: 'o'
};
// const board = Array(9).fill(null);

interface SquareProps {
  children: React.ReactNode;
  isSelected?: boolean;
  updateBoard: () => void;
  index: number;
};

const Square = ({ children, isSelected, updateBoard, index }: SquareProps) => {
  const className = isSelected ? 'w-20 h-20 border flex items-center justify-center text-4xl font-bold cursor-pointer bg-[#09f] color-[#fff]' : 'w-20 h-20 border flex items-center justify-center text-4xl font-bold cursor-pointer hover:bg-gray-400';
  const handleClick = () => {
    updateBoard(index);
  };

  return (
    <div onClick={handleClick} className={className}>
      {children}
    </div>
  );
};

const WinnerCombos = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function App() {
  const [board, setBoard] = useState(() => {
    const boardFromStorage = window.localStorage.getItem('board');
    return boardFromStorage ? JSON.parse(boardFromStorage) : Array(9).fill(null);
  });
  // const [board, setBoard] = useState(
  //   ['x', 'x', 'x', 'o', 'o', 'o', 'x', 'o', 'x']
  // );
  const [turn, setTurn] = useState(() => {
    const turnFromStorage = window.localStorage.getItem('turn');
    return turnFromStorage ?? Turns.X;
  });
  const [winner, setWinner] = useState(null);

  const checkWinner = (boardToCheck) => {
    for (const combo of WinnerCombos) {
      const [a, b, c] = combo;
      if (
        boardToCheck[a] &&
        boardToCheck[a] === boardToCheck[b] &&
        boardToCheck[a] === boardToCheck[c]
      ) {
        return boardToCheck[a];
      }
    };
    return null;
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setTurn(Turns.X);
    setWinner(null);

    window.localStorage.removeItem('board');
    window.localStorage.removeItem('turn');
  };

  const checkEndGame = (newBoard) => {
    return newBoard.every((square) => square !== null);
  };

  const updateBoard = (index: number) => {
    if (board[index] || winner) return;

    const newBoard = [...board];
    newBoard[index] = turn;
    setBoard(newBoard);

    const newTurn = turn === Turns.X ? Turns.O : Turns.X;
    setTurn(newTurn);

    window.localStorage.setItem('board', JSON.stringify(newBoard));
    window.localStorage.setItem('turn', newTurn);

    const newWinner = checkWinner(newBoard);
    if (newWinner) {
      confetti();
      setWinner(newWinner);
    } else if (checkEndGame(newBoard)) {
      setWinner(false);
    }
  };

  useEffect(() => {
    console.log('useEffect');
  }, [winner]);

  return (
    <main>
      <h1 className="text-2xl font-bold">Tic tac toe</h1>
      <button onClick={resetGame}>Reiniciar el juego</button>
      <section className="grid grid-cols-3 gap-2.5">
        {
          board.map((square, index) => {
            return (
              // <div key={index} className="w-20 h-20 border flex items-center justify-center text-4xl font-bold cursor-pointer hover:bg-gray-400">
              //   <span>
              //     {index}
              //   </span>
              // </div>
              <Square
                key={index}
                index={index}
                updateBoard={updateBoard}
              >
                {/* {index} */}
                {/* {board[index]} */}
                {square}
              </Square>
            )
          })
        }
      </section>
      <section className="flex gap-2.5 mt-5">
        <Square isSelected={turn === Turns.X}>{Turns.X}</Square>
        <Square isSelected={turn === Turns.O}>{Turns.O}</Square>
      </section>
      {
        winner !== null && (
          <section>
            <div>
              <h2>
                {
                  winner === false
                  ? 'Empate'
                  // : `Ha ganado ${winner}`
                  : 'Ganó'
                }
              </h2>
              <header>
                {winner && <Square>{winner}</Square>}
              </header>
              <footer>
                <button onClick={resetGame}>Empezar de nuevo</button>
              </footer>
            </div>
          </section>
        )
      }
    </main>
  )
}

export default App

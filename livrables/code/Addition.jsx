// Livrable 6 bis — le total réactif.
// Deux nombres en ÉTAT ; la somme n'est PAS un état : elle est recalculée à chaque rendu.
import { useState } from "react";

export default function Addition() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);

  return (
    <main>
      <h1>Addition</h1>
      <input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} />
      {" + "}
      <input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} />
      <p>Somme : {a + b}</p>
    </main>
  );
}

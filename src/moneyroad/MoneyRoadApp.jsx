import { S } from "../styles.js";
import { escucharSala, latirPresencia } from "./salaMoneyRoad.js";
import { useSalaSession } from "../shared/useSalaSession.js";
import LobbyMoneyRoad from "./LobbyMoneyRoad.jsx";
import JuegoMoneyRoad from "./JuegoMoneyRoad.jsx";
import CargandoDado from "../CargandoDado.jsx";

const CLAVE_LOCAL = "moneyroad_sesion";

export default function MoneyRoadApp({ uid, onVolverAlMenu, codigoInicial }) {
  const { codigo, sala, handleEntrar, handleSalir } = useSalaSession({
    claveLocal: CLAVE_LOCAL, escucharSala, latirPresencia, uid, codigoInicial,
  });

  if (!codigo) {
    return <LobbyMoneyRoad uid={uid} onEntrar={handleEntrar} onVolverAlMenu={onVolverAlMenu} codigoInicial={codigoInicial} />;
  }
  if (!sala) {
    return (
      <div style={S.page}>
        <CargandoDado texto="Entrando a la sala…" onVolver={onVolverAlMenu} />
      </div>
    );
  }
  return <JuegoMoneyRoad sala={sala} uid={uid} codigo={codigo} onSalir={handleSalir} />;
}

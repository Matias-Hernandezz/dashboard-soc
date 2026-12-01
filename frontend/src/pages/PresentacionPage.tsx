import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Server, ShieldAlert, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

import "./presentacion.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const reel = [
  "Laboratorio Ubuntu",
  "Suricata",
  "Fail2ban",
  "Agente Wazuh",
  "Manager en AWS",
  "wazuh-alerts",
  "n8n cada 2 min",
  "Neon",
  "AbuseIPDB",
  "ip-api",
  "incidente",
  "Discord",
  "dashboard de métricas",
];

type ExplainPoint = { label: string; text: string };

type Explain = {
  id: string;
  kicker: string;
  title: string;
  lead: string;
  points: readonly ExplainPoint[];
  image?: string;
  imageAlt?: string;
};

const explains: readonly Explain[] = [
  {
    id: "indice",
    kicker: "Sin pipeline",
    title: "Índice de Wazuh",
    lead: "La alerta ya existe en wazuh-alerts. Ahí se queda si nadie la baja: tiene regla, nivel, hora e IP, pero no hay fila, ni país, ni caso.",
    points: [
      {
        label: "Quién detecta",
        text: "Wazuh es el motor. n8n no mira el SSH en vivo: lee las alertas que el manager ya escribió en el índice.",
      },
      {
        label: "Qué hay en la alerta",
        text: "Identificador, regla, nivel, marca de tiempo y, si el sensor la vio, la IP de origen. Con eso alcanza para detectar. No alcanza para el dashboard de métricas.",
      },
      {
        label: "Qué no pasa",
        text: "Nadie consulta AbuseIPDB, nadie pide coordenadas y no se abre un incidente. El índice no es la base que lee Grafana ni esta sesión.",
      },
    ],
  },
  {
    id: "neon",
    kicker: "Con pipeline",
    title: "Neon",
    lead: "La misma alerta, si supera el nivel 5, queda en soc_events. A partir de esa fila el dashboard de métricas puede leer reputación, lugar y, si escala, el caso.",
    points: [
      {
        label: "Qué se guarda",
        text: "SOC-Core-Pipeline corre cada dos minutos, descarta lo que está por debajo del nivel 5 y inserta el resto. Si la alerta ya estaba, no se duplica.",
      },
      {
        label: "Qué se agrega",
        text: "Con IP pública, AbuseIPDB deja una puntuación y ip-api deja país y coordenadas. Sin IP de origen, ese paso no corre.",
      },
      {
        label: "Cuándo hay caso",
        text: "Nivel 10 o más dentro de la ventana de diez minutos abre el incidente en DETECTED. Al cerrarlo pasa a RESOLVED. El dashboard de métricas solo lee: no escribe la base.",
      },
    ],
  },
  {
    id: "lab",
    kicker: "01 · Laboratorio",
    title: "Generación del evento en el entorno de prueba",
    lead: "La prueba sale del entorno de laboratorio y pega en la Ubuntu 24.04. Tres piezas miran el mismo hecho, cada una en su capa.",
    points: [
      {
        label: "Suricata",
        text: "Mira la red. Lo que reconoce puede llegar a Wazuh como alerta, pero este recorrido de demostración es el SSH, no un escaneo.",
      },
      {
        label: "Fail2ban",
        text: "Mira el acceso y puede bloquear en el propio equipo. Es una barrera local: no reemplaza al caso que abre el pipeline.",
      },
      {
        label: "Agente",
        text: "El agente de Wazuh junta el registro del sistema y se lo manda al manager. Sin ese registro, la regla no tiene de qué disparar.",
      },
    ],
  },
  {
    id: "deteccion",
    kicker: "02 · Detección",
    title: "Disparo de la regla Wazuh (100100 / 100101)",
    lead: "El manager en AWS decide. Varios usuarios SSH inválidos, o varias contraseñas fallidas, dejan de ser líneas sueltas y pasan a ser una alerta.",
    points: [
      {
        label: "Reglas del recorrido",
        text: "100100 cubre usuarios SSH inválidos. 100101 cubre contraseñas fallidas. Las dos están mapeadas a fuerza bruta por adivinación de contraseña.",
      },
      {
        label: "Dónde queda",
        text: "La alerta se escribe en wazuh-alerts, con nivel y marca de tiempo. Ese índice es la fuente que después consulta n8n.",
      },
      {
        label: "Qué no es",
        text: "Una alerta no es todavía un incidente. Puede quedarse en el índice si el pipeline no la baja.",
      },
    ],
  },
  {
    id: "ingesta",
    kicker: "03 · Ingesta",
    title: "Ingesta periódica a Neon con deduplicación",
    lead: "SOC-Core-Pipeline despierta, lee una ventana corta del índice y decide qué merece una fila en Neon.",
    points: [
      {
        label: "Corte de ruido",
        text: "Por debajo del nivel 5 no se guarda. El corte existe para no llenar la base con avisos que no cambian la lectura.",
      },
      {
        label: "Una sola vez",
        text: "El ciclo puede volver a ver la misma alerta. La fila usa el identificador de Wazuh y, si ya existe, no inserta otra.",
      },
      {
        label: "Lista de confianza",
        text: "Una IP declarada como confiable se omite. La lista vive en el pipeline, no en esta página.",
      },
    ],
  },
  {
    id: "lugar",
    kicker: "04 · Reputación y lugar",
    title: "Enriquecimiento condicional (AbuseIPDB / ip-api)",
    lead: "La fila ya está. El enriquecimiento le pide contexto afuera y lo escribe al lado del evento. No inventa una dirección cuando el sensor no la trajo.",
    points: [
      {
        label: "AbuseIPDB",
        text: "Dice si esa IP fue reportada y deja una puntuación. Se consulta para eventos que todavía no fueron enriquecidos, de a tandas, para no golpear la API.",
      },
      {
        label: "ip-api",
        text: "Devuelve país y coordenadas. Esas coordenadas son las que después dibuja el mapa.",
      },
      {
        label: "Sin IP",
        text: "Si la alerta no tiene origen público, este paso no corre. En el resumen, la tasa de enriquecimiento se cuenta aparte sobre las IP públicas y sobre el total.",
      },
    ],
  },
  {
    id: "caso",
    kicker: "05 · Caso",
    title: "Apertura del incidente (umbral de nivel 10)",
    lead: "La tesis mide el caso, no el aviso de chat. Discord puede sonar. La fila del incidente es lo que queda para leer y para calcular tiempos.",
    points: [
      {
        label: "Cuándo se abre",
        text: "Si en los últimos diez minutos entró una alerta de nivel 10 o más, el pipeline crea el incidente. El vínculo es el id del evento, no un texto parecido.",
      },
      {
        label: "Estados",
        text: "El pipeline escribe DETECTED y, al cerrar, RESOLVED. En el dashboard de métricas, activo es cualquier estado distinto de RESOLVED.",
      },
      {
        label: "Tiempos",
        text: "MTTA es la creación del incidente menos la hora de la alerta. MTTR usa la hora de cierre, y solo si el caso se cerró. Los dos se leen en la ventana que elijas, no como un número fijo de esta página.",
      },
    ],
  },
  {
    id: "tablero-paso",
    kicker: "06 · Dashboard",
    title: "Dashboard de métricas (solo lectura)",
    lead: "La sesión abre el resumen. Desde ahí se recorren incidentes, mapa, MITRE, trazas y salud. Esta portada no lanza la prueba ni escribe la base.",
    points: [
      {
        label: "Qué muestra",
        text: "Lo que el pipeline ya guardó, en la ventana de tiempo elegida. Si no hay filas, la pantalla dice «sin datos».",
      },
      {
        label: "Qué enmascara",
        text: "Las IP públicas se muestran con el último octeto oculto. La subred 192.168 queda visible porque es el laboratorio.",
      },
      {
        label: "Qué queda afuera",
        text: "Los eventos de prueba 61 a 99 y los incidentes 1001 a 1005 no entran en las cuentas. Tampoco entra en el 73 del corpus lo que se corrió en noviembre.",
      },
    ],
  },
  {
    id: "resumen",
    kicker: "Dashboard de métricas",
    title: "Resumen",
    lead: "El estado del circuito en la ventana UTC elegida: cuánto entró, cuánto escaló y cuánto tardó el caso.",
    image: "/capturas/soc-resumen.png",
    imageAlt: "Pantalla Resumen del dashboard de métricas",
    points: [
      {
        label: "Indicadores",
        text: "Eventos totales, eventos de nivel 10 o más, incidentes activos, y la tasa de enriquecimiento sobre IP pública y sobre el total.",
      },
      {
        label: "Tiempos",
        text: "MTTA y MTTR en mediana, con el percentil 95 y el máximo. Salen de las tablas, no de una vista auxiliar vacía.",
      },
      {
        label: "Debajo",
        text: "Eventos por hora y por nivel, reglas e IP que más aparecen, países, reputación y incidentes por estado. La IP pública va enmascarada.",
      },
    ],
  },
  {
    id: "incidentes",
    kicker: "Dashboard de métricas",
    title: "Incidentes",
    lead: "El caso, de la detección al cierre. La lista se filtra por nivel, regla y estado, siempre dentro de la ventana del encabezado.",
    image: "/capturas/soc-incidentes.png",
    imageAlt: "Pantalla Incidentes del dashboard de métricas",
    points: [
      {
        label: "La fila",
        text: "Cada incidente apunta al evento que lo abrió. Abrir uno muestra título, estado, regla y las horas de creación y de cierre.",
      },
      {
        label: "Activo",
        text: "Activo no es un estado que escriba el pipeline. Es todo lo que todavía no está en RESOLVED.",
      },
      {
        label: "Lectura",
        text: "Desde acá no se cierra un caso ni se edita la base. Si la ventana no tiene filas, no se rellena con un ejemplo.",
      },
    ],
  },
  {
    id: "mapa",
    kicker: "Dashboard de métricas",
    title: "Mapa",
    lead: "El lugar que devolvió ip-api. Un punto existe solo si el enriquecimiento guardó coordenadas para esa IP pública.",
    image: "/capturas/soc-mapa.png",
    imageAlt: "Pantalla Mapa del dashboard de métricas",
    points: [
      {
        label: "De dónde sale",
        text: "País, latitud y longitud se escriben en el evento durante el enriquecimiento. El mapa no geolocaliza por su cuenta.",
      },
      {
        label: "Qué no aparece",
        text: "Una alerta sin IP de origen no tiene punto. Una IP privada del laboratorio tampoco pide país afuera.",
      },
      {
        label: "Cómo leerlo",
        text: "Agrupa orígenes de la ventana elegida. No dice que el país sea el atacante confirmado: dice de dónde informó la API.",
      },
    ],
  },
  {
    id: "mitre",
    kicker: "Dashboard de métricas",
    title: "MITRE",
    lead: "La técnica asociada a la regla que disparó. El dashboard de métricas no clasifica solo: usa el mapa regla → técnica del laboratorio.",
    image: "/capturas/soc-mitre.png",
    imageAlt: "Pantalla MITRE del dashboard de métricas",
    points: [
      {
        label: "El recorrido SSH",
        text: "Las reglas 100100 y 100101 cuentan como T1110.001, fuerza bruta por adivinación de contraseña.",
      },
      {
        label: "La grilla",
        text: "Muestra técnica, táctica, qué reglas aportaron y cuántos disparos hubo en la ventana. Es un conteo, no una pericia.",
      },
      {
        label: "Otras reglas",
        text: "El mismo mapa cubre piezas del laboratorio además del SSH, como descubrimiento de servicios o cuentas válidas, cuando esas reglas disparan.",
      },
    ],
  },
  {
    id: "trazas",
    kicker: "Dashboard de métricas",
    title: "Trazas",
    lead: "El camino de un evento concreto, de la alerta al caso. Sirve para ver si ese hecho cumplió las cinco condiciones de la hipótesis.",
    image: "/capturas/soc-trazas.png",
    imageAlt: "Pantalla Trazas del dashboard de métricas",
    points: [
      {
        label: "C1 y C2",
        text: "C1 pide la alerta con hora e IP de origen. C2 pide la fila guardada, enriquecida, con reputación y país.",
      },
      {
        label: "C3",
        text: "C3 pide el incidente vinculado, con creación y cierre, y la acción de aviso. El aviso no reemplaza al caso.",
      },
      {
        label: "C4 y C5",
        text: "C4 compara la vista de línea de tiempo con soc_events en la hora de ese evento. C5 mira que las marcas de tiempo permitan calcular ingesta, enriquecimiento y cierre.",
      },
    ],
  },
  {
    id: "salud",
    kicker: "Dashboard de métricas",
    title: "Salud",
    lead: "Si el pipeline está escribiendo o si el último ciclo falló. No reinicia n8n: muestra señales.",
    image: "/capturas/soc-salud.png",
    imageAlt: "Pantalla Salud del dashboard de métricas",
    points: [
      {
        label: "Ahora",
        text: "Estado de la API y de PostgreSQL, la hora del último evento de Wazuh, el atraso de ingesta y cuántos eventos entraron en 24 horas.",
      },
      {
        label: "Atraso",
        text: "El atraso es la hora actual menos la última marca de Wazuh. Si el pipeline está pausado, ese número crece y el índice se queda solo.",
      },
      {
        label: "Fallos",
        text: "Los errores de workflow de las últimas 24 horas salen de soc_error_logs. El gráfico de barras cuenta eventos por hora, no casos.",
      },
    ],
  },
];

const explainById = Object.fromEntries(explains.map((item) => [item.id, item]));

const stations = [
  {
    id: "lab",
    n: "01",
    name: "Laboratorio",
    text: "El intento sale del entorno de prueba y entra a la VM Ubuntu 24.04. Suricata mira la red, Fail2ban el acceso y el agente de Wazuh junta el registro.",
  },
  {
    id: "deteccion",
    n: "02",
    name: "Detección",
    text: "El manager en AWS aplica la regla. Varios intentos de usuario SSH inválido, o varias contraseñas fallidas, quedan como alerta en wazuh-alerts.",
  },
  {
    id: "ingesta",
    n: "03",
    name: "Ingesta",
    text: "SOC-Core-Pipeline despierta cada dos minutos, descarta lo que está por debajo del nivel 5 y guarda el resto en Neon. Si la misma alerta vuelve a entrar, no se duplica.",
  },
  {
    id: "lugar",
    n: "04",
    name: "Reputación y lugar",
    text: "AbuseIPDB dice si esa dirección ya fue reportada. ip-api devuelve país y coordenadas. Una alerta sin dirección de origen no pasa por este paso.",
  },
  {
    id: "caso",
    n: "05",
    name: "Caso",
    text: "Si en los últimos diez minutos entró una alerta de nivel 10 o más, el pipeline abre el incidente y puede avisar por Discord. La tesis mide el caso, no ese aviso.",
  },
  {
    id: "tablero-paso",
    n: "06",
    name: "Dashboard",
    text: "El ingreso abre la lectura: resumen, incidentes, mapa, MITRE, trazas y salud del circuito. Esta página no lanza la prueba.",
  },
] as const;

const fields = [
  { step: 0, label: "Origen", value: "Laboratorio · intento SSH" },
  { step: 1, label: "Regla", value: "100100 · usuarios SSH inválidos" },
  { step: 2, label: "Nivel", value: "10 o más · escala a caso" },
  { step: 2, label: "Ingesta", value: "ciclo de 2 min · sin duplicar" },
  { step: 3, label: "Reputación", value: "AbuseIPDB · si hay IP pública" },
  { step: 3, label: "Lugar", value: "país y coordenadas · ip-api" },
  { step: 4, label: "Estado", value: "DETECTED y, al cerrar, RESOLVED" },
  { step: 5, label: "Lectura", value: "dashboard de métricas · solo lectura" },
] as const;

const readings = [
  {
    id: "resumen",
    src: "/capturas/soc-resumen.png",
    name: "Resumen",
    text: "Eventos, casos activos y tiempos de la ventana. Si no hay filas, dice sin datos.",
  },
  {
    id: "incidentes",
    src: "/capturas/soc-incidentes.png",
    name: "Incidentes",
    text: "El caso, de la detección al cierre. Se filtra por nivel, regla y estado.",
  },
  {
    id: "mapa",
    src: "/capturas/soc-mapa.png",
    name: "Mapa",
    text: "Coordenadas que devolvió ip-api. Sin IP pública no hay punto.",
  },
  {
    id: "mitre",
    src: "/capturas/soc-mitre.png",
    name: "MITRE",
    text: "La técnica de la regla. El SSH del laboratorio es adivinación de contraseña.",
  },
  {
    id: "trazas",
    src: "/capturas/soc-trazas.png",
    name: "Trazas",
    text: "Un evento, de la alerta al caso, contra las cinco condiciones.",
  },
  {
    id: "salud",
    src: "/capturas/soc-salud.png",
    name: "Salud",
    text: "Si el pipeline escribe, cuánto atrasa y si el último ciclo falló.",
  },
] as const;

function setJourneyProgress(root: HTMLElement, progress: number) {
  const times = root.querySelectorAll<HTMLElement>(".time");
  const cards = root.querySelectorAll<HTMLElement>(".field");
  const index = Math.min(times.length - 1, Math.max(0, Math.floor(progress * times.length)));
  const previous = Number(root.dataset.step ?? "-1");

  times.forEach((node, i) => {
    const on = i === index;
    node.classList.toggle("is-active", on);
    if (on) node.setAttribute("aria-current", "step");
    else node.removeAttribute("aria-current");
  });
  cards.forEach((node) => {
    node.classList.toggle("is-on", Number(node.dataset.step) <= index);
  });

  const meter = root.querySelector<HTMLElement>(".case__meter span");
  if (meter) meter.style.transform = `scaleX(${Math.min(1, Math.max(progress, 0.04))})`;

  if (previous === index) return;
  root.dataset.step = String(index);
  const station = stations[index];
  const now = root.querySelector<HTMLElement>(".now");
  if (!now || !station) return;
  const n = now.querySelector(".now__n");
  const name = now.querySelector(".now__name");
  const text = now.querySelector(".now__text");
  if (n) n.textContent = station.n;
  if (name) name.textContent = station.name;
  if (text) text.textContent = station.text;
  gsap.fromTo(
    now,
    { autoAlpha: 0, y: 10 },
    { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out", overwrite: "auto" },
  );
}

function bindLivingCards(root: HTMLElement) {
  const cards = root.querySelectorAll<HTMLElement>(".living");
  const cleanups: Array<() => void> = [];

  cards.forEach((el) => {
    const move = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty("--mx", `${x}%`);
      el.style.setProperty("--my", `${y}%`);
      if (el.classList.contains("living--tilt")) {
        el.style.setProperty("--rx", `${((y - 50) / 50) * -2.5}deg`);
        el.style.setProperty("--ry", `${((x - 50) / 50) * 3.5}deg`);
      }
    };
    const enter = () => el.classList.add("is-hot");
    const leave = () => {
      el.classList.remove("is-hot");
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    cleanups.push(() => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
    });
  });

  return () => cleanups.forEach((cleanup) => cleanup());
}

function ExplainDialog({
  item,
  opener,
  onClose,
}: {
  item: Explain;
  opener: HTMLElement;
  onClose: () => void;
}) {
  const titleId = useId();
  const scrimRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    const panel = panelRef.current;
    const scrim = scrimRef.current;
    if (!panel || !scrim) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const card = opener.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const ox = ((card.left + card.width / 2 - box.left) / box.width) * 100;
    const oy = ((card.top + card.height / 2 - box.top) / box.height) * 100;
    panel.style.transformOrigin = `${Math.min(140, Math.max(-40, ox))}% ${Math.min(140, Math.max(-40, oy))}%`;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const ctx = gsap.context(() => {
      gsap.fromTo(scrim, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduce ? 0.2 : 0.32, ease: "power2.out" });
      gsap.fromTo(
        panel,
        { autoAlpha: 0, scale: reduce ? 1 : 0.94, filter: reduce ? "none" : "blur(12px)" },
        {
          autoAlpha: 1,
          scale: 1,
          filter: "blur(0px)",
          duration: reduce ? 0.2 : 0.42,
          ease: "power3.out",
        },
      );
    });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>("button, a[href]")].filter(
        (node) => !node.hasAttribute("disabled"),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      ctx.revert();
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      opener.focus();
    };
  }, [opener]);

  function dismiss() {
    if (closing.current) return;
    closing.current = true;
    const panel = panelRef.current;
    const scrim = scrimRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!panel || !scrim) {
      onClose();
      return;
    }
    gsap.killTweensOf([panel, scrim]);
    gsap.to(scrim, { autoAlpha: 0, duration: reduce ? 0.16 : 0.24, ease: "power2.in" });
    gsap.to(panel, {
      autoAlpha: 0,
      scale: reduce ? 1 : 0.96,
      filter: reduce ? "none" : "blur(10px)",
      duration: reduce ? 0.16 : 0.28,
      ease: "power3.in",
      onComplete: onClose,
    });
  }

  return (
    <div className="explain" role="presentation">
      <button ref={scrimRef} className="explain__scrim" type="button" aria-label="Cerrar" onClick={dismiss} />
      <div
        ref={panelRef}
        className="explain__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <button ref={closeRef} className="explain__close" type="button" onClick={dismiss}>
          <X aria-hidden="true" />
          Cerrar
        </button>
        <p className="kicker">{item.kicker}</p>
        <h2 id={titleId}>{item.title}</h2>
        <p className="explain__lead">{item.lead}</p>
        {item.image ? <img className="explain__shot" src={item.image} alt={item.imageAlt ?? ""} /> : null}
        <dl className="explain__points">
          {item.points.map((point) => (
            <div key={point.label}>
              <dt>{point.label}</dt>
              <dd>{point.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

export function PresentacionPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  function openExplain(id: string, opener: HTMLElement) {
    opener.classList.remove("is-hot");
    opener.style.setProperty("--rx", "0deg");
    opener.style.setProperty("--ry", "0deg");
    openerRef.current = opener;
    setOpenId(id);
  }

  useGSAP(
    () => {
      document.title = "Mini-SOC";
      const root = rootRef.current;
      if (!root) return;

      const motion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
      if (!motion) return;

      const unbind = bindLivingCards(root);

      const nav = root.querySelector(".nav");
      const meter = root.querySelector(".nav__meter");
      if (meter) {
        gsap.to(meter, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
          },
        });
      }
      if (nav) {
        ScrollTrigger.create({
          start: 12,
          end: "max",
          onToggle: (self) => nav.classList.toggle("is-scrolled", self.isActive),
        });
      }

      const hero = root.querySelector(".hero");
      if (hero) {
        gsap.from(hero.querySelectorAll(".hero__copy > *"), {
          autoAlpha: 0,
          y: 18,
          duration: 0.55,
          ease: "power3.out",
          stagger: 0.06,
        });
        gsap.from(hero.querySelector(".hero__aside"), {
          autoAlpha: 0,
          y: 22,
          duration: 0.7,
          delay: 0.12,
          ease: "power3.out",
        });
        gsap.to(hero.querySelector(".hero__grid"), {
          yPercent: -18,
          ease: "none",
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      root.querySelectorAll(".problem .lift, .readings .lift").forEach((lift) => {
        gsap.from(lift, {
          autoAlpha: 0,
          y: 32,
          ease: "none",
          scrollTrigger: {
            trigger: lift,
            start: "top 92%",
            end: "top 62%",
            scrub: 0.6,
          },
        });
      });

      root.querySelectorAll<HTMLElement>(".shot img").forEach((img) => {
        gsap.fromTo(
          img,
          { yPercent: -7 },
          {
            yPercent: 7,
            ease: "none",
            scrollTrigger: {
              trigger: img.closest(".card"),
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      });

      const corpusCount = root.querySelector(".corpus__count b");
      if (corpusCount) {
        gsap.from(corpusCount, {
          scale: 0.9,
          autoAlpha: 0.35,
          transformOrigin: "left bottom",
          ease: "none",
          scrollTrigger: {
            trigger: root.querySelector(".corpus"),
            start: "top 88%",
            end: "top 58%",
            scrub: 0.45,
          },
        });
      }

      const journey = root.querySelector<HTMLElement>(".journey");
      const wide = window.matchMedia("(min-width: 1024px)").matches;
      if (!journey || !wide) return () => unbind();

      journey.dataset.scrub = "on";
      setJourneyProgress(journey, 0);
      ScrollTrigger.create({
        trigger: journey,
        start: "top top",
        end: "+=160%",
        pin: true,
        scrub: 1,
        anticipatePin: 1,
        onUpdate: (self) => setJourneyProgress(journey, self.progress),
      });

      return () => unbind();
    },
    { scope: rootRef },
  );

  return (
    <div className="landing" ref={rootRef}>
      <header className="nav" inert={openId ? true : undefined}>
        <span className="nav__meter" aria-hidden="true" />
        <div className="wrap nav__row">
          <Link className="wordmark" to="/">
            Mini-SOC
          </Link>
          <nav className="nav__links" aria-label="Secciones">
            <a href="#recorrido">Recorrido</a>
            <a href="#corpus">Corpus</a>
            <a href="#tablero">Dashboard</a>
          </nav>
          <Link className="btn" to="/login">
            Iniciar sesión
          </Link>
        </div>
      </header>

      <div className="marquee" tabIndex={0} aria-label={reel.join(", ")}>
        <div className="marquee__track" aria-hidden="true">
          {[0, 1].map((copy) => (
            <div className="marquee__group" key={copy}>
              {reel.map((word) => (
                <span key={`${copy}-${word}`}>{word}</span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <main inert={openId ? true : undefined}>
        <section className="hero">
          <div className="hero__grid" aria-hidden="true" />
          <div className="wrap hero__layout">
            <div className="hero__copy">
              <p className="kicker">Mini-SOC · tesis · Tecnicatura Universitaria en Programación</p>
              <h1>Detección, ingesta y respuesta: un SOC académico extremo a extremo.</h1>
              <p className="lead">
                En el laboratorio, Suricata, Fail2ban y el agente de Wazuh ven el hecho. Cada dos
                minutos, n8n lo baja a Neon, le pide reputación y lugar y, si escala, lo abre como
                caso. El dashboard de métricas solo lee lo que ya quedó escrito.
              </p>
              <Link className="btn" to="/login">
                Iniciar sesión
              </Link>
            </div>
            <div className="hero__aside">
            <aside className="glass living living--tilt" aria-label="Ficha del recorrido de demostración">
              <span className="glass__trace" aria-hidden="true" />
              <p className="glass__kicker">Caso</p>
              <p className="glass__empty">Intento SSH del laboratorio. Recorrido de demostración.</p>
              <dl>
                <div>
                  <dt>Origen</dt>
                  <dd>Laboratorio · intento SSH</dd>
                </div>
                <div>
                  <dt>Regla</dt>
                  <dd>100100 · usuarios SSH inválidos</dd>
                </div>
                <div>
                  <dt>Nivel</dt>
                  <dd className="is-level">10 o más · escala a caso</dd>
                </div>
                <div>
                  <dt>Estado</dt>
                  <dd>DETECTED y, al cerrar, RESOLVED</dd>
                </div>
              </dl>
            </aside>
            </div>
          </div>
        </section>

        <section className="problem" aria-labelledby="problem-title">
          <div className="wrap">
            <h2 id="problem-title">Qué cambia cuando la alerta pasa por el pipeline.</h2>
            <p className="section-lead">
              Las dos tarjetas se abren. Una es la alerta quieta. La otra es la fila que el pipeline ya escribió.
            </p>
            <div className="problem__grid">
              <button
                className="card living living--tilt"
                type="button"
                onClick={(event) => openExplain("indice", event.currentTarget)}
              >
                <div className="lift">
                  <ShieldAlert aria-hidden="true" />
                  <h3>Índice de Wazuh</h3>
                  <p>
                    La alerta existe en wazuh-alerts. Nadie le pide reputación, nadie le asigna un lugar y
                    no hay caso para abrir.
                  </p>
                  <span className="more">Abrir detalle</span>
                </div>
              </button>
              <button
                className="card card--live living living--tilt"
                type="button"
                onClick={(event) => openExplain("neon", event.currentTarget)}
              >
                <div className="lift">
                  <Server aria-hidden="true" />
                  <h3>Neon</h3>
                  <p>
                    La misma alerta queda en soc_events, con país y puntuación si hay IP pública y, si el
                    nivel alcanza el corte, un incidente.
                  </p>
                  <span className="more">Abrir detalle</span>
                </div>
              </button>
            </div>
          </div>
        </section>

        <section className="journey" id="recorrido" aria-labelledby="journey-title">
          <div className="journey__stage wrap">
            <div className="journey__copy">
              <p className="kicker">Un intento de SSH</p>
              <h2 id="journey-title">Trazabilidad del caso de prueba: seis etapas del pipeline.</h2>
              <p className="note">
                Recorrido de demostración del laboratorio, reglas 100100 y 100101. No es un caso en
                vivo ni una fila de la base. Cada tiempo se abre y dice qué entra en ese paso.
              </p>
              <ol className="times">
                {stations.map((station) => (
                  <li key={station.n}>
                    <button
                      className="time"
                      type="button"
                      onClick={(event) => openExplain(station.id, event.currentTarget)}
                    >
                      <span>{station.n}</span>
                      <div>
                        <h3>{station.name}</h3>
                        <p>{station.text}</p>
                      </div>
                    </button>
                  </li>
                ))}
              </ol>
              <div className="now">
                <p className="now__n">{stations[0].n}</p>
                <h3 className="now__name">{stations[0].name}</h3>
                <p className="now__text">{stations[0].text}</p>
              </div>
            </div>
            <article className="case living" aria-label="Recorrido de demostración">
              <span className="case__meter" aria-hidden="true">
                <span />
              </span>
              <p className="case__label">Recorrido de demostración · no es un caso en vivo</p>
              <dl>
                {fields.map((field) => (
                  <div className="field is-on" data-step={field.step} key={field.label}>
                    <dt>{field.label}</dt>
                    <dd className={field.label === "Nivel" ? "is-level" : undefined}>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          </div>
        </section>

        <section className="corpus" id="corpus" aria-labelledby="corpus-title">
          <div className="wrap corpus__row">
            <p className="corpus__count">
              <b>73</b>
              <span>casos</span>
            </p>
            <p id="corpus-title">
              Del 10 al 27 de septiembre de 2026. Ventana del corpus, apartado 6.1, consulta B.5.
              Los cinco incidentes de prueba quedan afuera. Las campañas de noviembre no entran en
              esta cifra.
            </p>
          </div>
        </section>

        <section className="readings" id="tablero" aria-labelledby="readings-title">
          <div className="wrap">
            <h2 id="readings-title">Pantallas del dashboard de métricas: qué mide cada vista</h2>
            <p className="section-lead">
              Seis lecturas de la misma base. Abrí una tarjeta para ver qué mide y qué deja vacía si no hay datos.
            </p>
            <div className="readings__grid">
              {readings.map((item) => (
                <button
                  className="card living living--tilt"
                  type="button"
                  key={item.name}
                  onClick={(event) => openExplain(item.id, event.currentTarget)}
                >
                  <div className="lift">
                    <div className="shot">
                      <img src={item.src} alt="" />
                    </div>
                    <h3>{item.name}</h3>
                    <p>{item.text}</p>
                    <span className="more">Abrir detalle</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="close">
          <div className="wrap close__inner">
            <h2>El dashboard queda disponible tras iniciar sesión.</h2>
            <p>La sesión abre el resumen. A partir de ahí se recorren los casos que el pipeline ya guardó.</p>
            <Link className="btn" to="/login">
              Iniciar sesión
            </Link>
          </div>
        </section>
      </main>

      <footer className="colophon" inert={openId ? true : undefined}>
        <p className="wrap">
          LogSquad. Alarcón y Hernández. Técnico universitario en Programación. Laboratorio
          académico para mostrar cómo un aviso queda como caso.
        </p>
      </footer>
      {openId && explainById[openId] && openerRef.current ? (
        <ExplainDialog item={explainById[openId]} opener={openerRef.current} onClose={() => setOpenId(null)} />
      ) : null}
    </div>
  );
}

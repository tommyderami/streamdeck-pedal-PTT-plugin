let socket;
let context;
let action;
let settings = {};

const ids = ["preset", "command", "option", "control", "shift"];

window.connectElgatoStreamDeckSocket = (port, uuid, registerEvent, info, actionInfoJSON) => {
  const actionInfo = JSON.parse(actionInfoJSON);
  context = uuid;
  action = actionInfo.action;
  settings = actionInfo.payload.settings || {};
  hydrate();

  socket = new WebSocket(`ws://127.0.0.1:${port}`);
  socket.onopen = () => socket.send(JSON.stringify({ event: registerEvent, uuid }));
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.event === "didReceiveSettings") {
      settings = message.payload.settings || {};
      hydrate();
    }
  };
};

function hydrate() {
  document.querySelector("#preset").value = settings.preset || "rightOption";
  for (const id of ids.slice(1)) document.querySelector(`#${id}`).checked = settings[id] === true;
  const modifierOnly = ["rightOption", "leftOption", "rightControl", "leftControl"].includes(document.querySelector("#preset").value);
  document.querySelector("#modifiers").disabled = modifierOnly;
}

function save() {
  settings = {
    preset: document.querySelector("#preset").value,
    command: document.querySelector("#command").checked,
    option: document.querySelector("#option").checked,
    control: document.querySelector("#control").checked,
    shift: document.querySelector("#shift").checked
  };
  hydrate();
  socket?.send(JSON.stringify({ event: "setSettings", context, payload: settings }));
}

for (const id of ids) document.querySelector(`#${id}`).addEventListener("change", save);

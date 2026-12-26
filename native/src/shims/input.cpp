#include "input.h"

#include <algorithm>
#include <cstdio>
#include <string>
#include <vector>

#include "../napi/napi_util.h"

namespace shims {
namespace {

// Pixels por "linha" da roda do mouse — o DOM entrega delta em pixels
// (deltaMode 0) e o SDL entrega em cliques. 100 é o passo que o Chromium usa.
constexpr double kWheelLineHeight = 100.0;

std::vector<SDL_Gamepad*> g_gamepads;
SDL_Window* g_window = nullptr;

// ── teclado: SDL → nomes da API de browser (key/code) ──────────────────────

std::string browserKeyName(const SDL_KeyboardEvent& key) {
  switch (key.key) {
    case SDLK_UP: return "ArrowUp";
    case SDLK_DOWN: return "ArrowDown";
    case SDLK_LEFT: return "ArrowLeft";
    case SDLK_RIGHT: return "ArrowRight";
    case SDLK_RETURN: return "Enter";
    case SDLK_ESCAPE: return "Escape";
    case SDLK_SPACE: return " ";
    case SDLK_TAB: return "Tab";
    case SDLK_BACKSPACE: return "Backspace";
    case SDLK_LSHIFT:
    case SDLK_RSHIFT: return "Shift";
    default: {
      const char* name = SDL_GetKeyName(key.key);
      std::string out = name ? name : "";
      // Browser: letras minúsculas em `key` (sem shift). SDL dá "A".
      if (out.size() == 1 && out[0] >= 'A' && out[0] <= 'Z')
        out[0] = static_cast<char>(out[0] - 'A' + 'a');
      return out;
    }
  }
}

std::string browserCodeName(const SDL_KeyboardEvent& key) {
  switch (key.key) {
    case SDLK_UP: return "ArrowUp";
    case SDLK_DOWN: return "ArrowDown";
    case SDLK_LEFT: return "ArrowLeft";
    case SDLK_RIGHT: return "ArrowRight";
    case SDLK_RETURN: return "Enter";
    case SDLK_ESCAPE: return "Escape";
    case SDLK_SPACE: return "Space";
    default: {
      const char* name = SDL_GetKeyName(key.key);
      std::string base = name ? name : "";
      if (base.size() == 1 && base[0] >= 'A' && base[0] <= 'Z')
        return "Key" + base;
      if (base.size() == 1 && base[0] >= '0' && base[0] <= '9')
        return "Digit" + base;
      return base;
    }
  }
}

void setString(napi_env env, napi_value obj, const char* name,
               const std::string& value) {
  napi_value v = nullptr;
  napi_create_string_utf8(env, value.c_str(), NAPI_AUTO_LENGTH, &v);
  napi_set_named_property(env, obj, name, v);
}

void setNumber(napi_env env, napi_value obj, const char* name, double value) {
  napi_value v = nullptr;
  napi_create_double(env, value, &v);
  napi_set_named_property(env, obj, name, v);
}

void setBool(napi_env env, napi_value obj, const char* name, bool value) {
  napi_value v = nullptr;
  napi_get_boolean(env, value, &v);
  napi_set_named_property(env, obj, name, v);
}

// Entrega o evento pro JS via globalThis.__cortexDispatchInput (instalado
// pelo prelude — ele redistribui pra window/document/body).
void dispatchToJs(napi_env env, napi_value eventObj) {
  napi_value global = nullptr;
  napi_get_global(env, &global);
  napi_value dispatch = nullptr;
  if (!njs::getNamed(env, global, "__cortexDispatchInput", &dispatch)) return;
  njs::callJsLogged(env, dispatch, 1, &eventObj, "input");
}

void dispatchKeyEvent(napi_env env, const SDL_KeyboardEvent& key, bool down) {
  napi_handle_scope scope = nullptr;
  napi_open_handle_scope(env, &scope);
  napi_value event = njs::makeObject(env);
  setString(env, event, "type", down ? "keydown" : "keyup");
  setString(env, event, "key", browserKeyName(key));
  setString(env, event, "code", browserCodeName(key));
  setBool(env, event, "repeat", key.repeat);
  dispatchToJs(env, event);
  napi_close_handle_scope(env, scope);
}

void dispatchPointerEvent(napi_env env, const char* type,
                          const SDL_MouseButtonEvent& button) {
  napi_handle_scope scope = nullptr;
  napi_open_handle_scope(env, &scope);
  napi_value event = njs::makeObject(env);
  setString(env, event, "type", type);
  setNumber(env, event, "clientX", button.x);
  setNumber(env, event, "clientY", button.y);
  setNumber(env, event, "button", button.button - 1);
  dispatchToJs(env, event);
  napi_close_handle_scope(env, scope);
}

// Movimento do mouse. O editor (gizmo do TransformControls, câmera livre) vive
// disto — sem `pointermove` dá pra clicar mas não pra ARRASTAR (SPEC-0202).
// `buttons` é a máscara do W3C (1 = esquerdo), que é o que o three consulta.
void dispatchMotionEvent(napi_env env, const SDL_MouseMotionEvent& motion) {
  napi_handle_scope scope = nullptr;
  napi_open_handle_scope(env, &scope);
  napi_value event = njs::makeObject(env);
  setString(env, event, "type", "pointermove");
  setNumber(env, event, "clientX", motion.x);
  setNumber(env, event, "clientY", motion.y);
  setNumber(env, event, "movementX", motion.xrel);
  setNumber(env, event, "movementY", motion.yrel);
  setNumber(env, event, "buttons", motion.state);
  dispatchToJs(env, event);
  napi_close_handle_scope(env, scope);
}

// Roda do mouse → `wheel` do DOM. O sinal de `deltaY` segue o browser (para
// BAIXO é positivo); o SDL entrega o contrário.
void dispatchWheelEvent(napi_env env, const SDL_MouseWheelEvent& wheel) {
  napi_handle_scope scope = nullptr;
  napi_open_handle_scope(env, &scope);
  napi_value event = njs::makeObject(env);
  setString(env, event, "type", "wheel");
  setNumber(env, event, "deltaX", wheel.x * kWheelLineHeight);
  setNumber(env, event, "deltaY", -wheel.y * kWheelLineHeight);
  setNumber(env, event, "clientX", wheel.mouse_x);
  setNumber(env, event, "clientY", wheel.mouse_y);
  dispatchToJs(env, event);
  napi_close_handle_scope(env, scope);
}

// Janela perdeu o foco → `blur` no window. O shim de pointer lock solta o lock
// aqui; sem isso o SDL3 religaria o modo relativo sozinho na volta do foco
// (o browser não religa — SPEC-0285).
void dispatchBlurEvent(napi_env env) {
  napi_handle_scope scope = nullptr;
  napi_open_handle_scope(env, &scope);
  napi_value event = njs::makeObject(env);
  setString(env, event, "type", "blur");
  dispatchToJs(env, event);
  napi_close_handle_scope(env, scope);
}

// __cortexInput.setPointerLock(on): modo relativo do SDL3 = cursor escondido e
// preso, com xrel/yrel seguindo no SDL_EVENT_MOUSE_MOTION (→ movementX/Y).
napi_value jsSetPointerLock(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value arg = nullptr;
  napi_get_cb_info(env, info, &argc, &arg, nullptr, nullptr);
  bool on = false;
  if (argc > 0) napi_get_value_bool(env, arg, &on);
  if (g_window && !SDL_SetWindowRelativeMouseMode(g_window, on))
    std::printf("[input] SDL_SetWindowRelativeMouseMode falhou: %s\n", SDL_GetError());
  return njs::undefined(env);
}

// ── gamepads: SDL_Gamepad → snapshot no layout "standard" do W3C ───────────

void openGamepad(SDL_JoystickID id) {
  if (SDL_Gamepad* pad = SDL_OpenGamepad(id)) g_gamepads.push_back(pad);
}

void closeGamepad(SDL_JoystickID id) {
  for (auto it = g_gamepads.begin(); it != g_gamepads.end(); ++it) {
    if (SDL_GetGamepadID(*it) == id) {
      SDL_CloseGamepad(*it);
      g_gamepads.erase(it);
      return;
    }
  }
}

void pushButton(napi_env env, napi_value buttons, uint32_t index,
                bool pressed, double value) {
  napi_value button = njs::makeObject(env);
  setBool(env, button, "pressed", pressed);
  setBool(env, button, "touched", pressed);
  setNumber(env, button, "value", value);
  napi_set_element(env, buttons, index, button);
}

double axisValue(SDL_Gamepad* pad, SDL_GamepadAxis axis) {
  return SDL_GetGamepadAxis(pad, axis) / 32767.0;
}

napi_value makeGamepadSnapshot(napi_env env, SDL_Gamepad* pad,
                               uint32_t index) {
  napi_value out = njs::makeObject(env);
  const char* name = SDL_GetGamepadName(pad);
  setString(env, out, "id", name ? name : "gamepad");
  setNumber(env, out, "index", index);
  setBool(env, out, "connected", true);
  setString(env, out, "mapping", "standard");

  // Ordem "standard" do W3C: A B X Y LB RB LT RT Back Start LS RS dpad(4)
  napi_value buttons = nullptr;
  napi_create_array(env, &buttons);
  const SDL_GamepadButton order[] = {
      SDL_GAMEPAD_BUTTON_SOUTH, SDL_GAMEPAD_BUTTON_EAST,
      SDL_GAMEPAD_BUTTON_WEST, SDL_GAMEPAD_BUTTON_NORTH,
      SDL_GAMEPAD_BUTTON_LEFT_SHOULDER, SDL_GAMEPAD_BUTTON_RIGHT_SHOULDER,
  };
  uint32_t i = 0;
  for (SDL_GamepadButton b : order) {
    bool pressed = SDL_GetGamepadButton(pad, b);
    pushButton(env, buttons, i++, pressed, pressed ? 1.0 : 0.0);
  }
  double lt = axisValue(pad, SDL_GAMEPAD_AXIS_LEFT_TRIGGER);
  double rt = axisValue(pad, SDL_GAMEPAD_AXIS_RIGHT_TRIGGER);
  pushButton(env, buttons, i++, lt > 0.5, lt);
  pushButton(env, buttons, i++, rt > 0.5, rt);
  const SDL_GamepadButton tail[] = {
      SDL_GAMEPAD_BUTTON_BACK, SDL_GAMEPAD_BUTTON_START,
      SDL_GAMEPAD_BUTTON_LEFT_STICK, SDL_GAMEPAD_BUTTON_RIGHT_STICK,
      SDL_GAMEPAD_BUTTON_DPAD_UP, SDL_GAMEPAD_BUTTON_DPAD_DOWN,
      SDL_GAMEPAD_BUTTON_DPAD_LEFT, SDL_GAMEPAD_BUTTON_DPAD_RIGHT,
      SDL_GAMEPAD_BUTTON_GUIDE,
  };
  for (SDL_GamepadButton b : tail) {
    bool pressed = SDL_GetGamepadButton(pad, b);
    pushButton(env, buttons, i++, pressed, pressed ? 1.0 : 0.0);
  }
  napi_set_named_property(env, out, "buttons", buttons);

  napi_value axes = nullptr;
  napi_create_array(env, &axes);
  const SDL_GamepadAxis axisOrder[] = {
      SDL_GAMEPAD_AXIS_LEFTX, SDL_GAMEPAD_AXIS_LEFTY,
      SDL_GAMEPAD_AXIS_RIGHTX, SDL_GAMEPAD_AXIS_RIGHTY,
  };
  for (uint32_t a = 0; a < 4; ++a) {
    napi_value v = nullptr;
    napi_create_double(env, axisValue(pad, axisOrder[a]), &v);
    napi_set_element(env, axes, a, v);
  }
  napi_set_named_property(env, out, "axes", axes);
  return out;
}

napi_value jsGetGamepads(napi_env env, napi_callback_info) {
  napi_value out = nullptr;
  napi_create_array(env, &out);
  // Gate de FOCO (paridade com o browser): sem foco de teclado na janela, o
  // controle não é lido — senão o MESMO controle físico ecoa em toda instância
  // aberta (o export em segundo plano andava sozinho enquanto o dev usava o
  // Studio, e vice-versa).
  SDL_Window* focused = SDL_GetKeyboardFocus();
  if (!focused) return out;  // lista vazia = nenhum pad (padrão do browser)
  for (uint32_t i = 0; i < g_gamepads.size(); ++i) {
    napi_set_element(env, out, i, makeGamepadSnapshot(env, g_gamepads[i], i));
  }
  return out;
}

// Intensidade 0..1 do JS → 0..65535 do SDL. NaN cai no 0 (comparação falsa).
Uint16 rumbleLevel(double value) {
  return value > 0 ? static_cast<Uint16>(std::min(value, 1.0) * 0xFFFF) : 0;
}

// __cortexInput.rumble(index, strong, weak, ms) → bool (SPEC-0824). `strong` é o
// motor grave (esquerdo) e `weak` o agudo; o SDL para sozinho no fim da duração.
napi_value jsRumble(napi_env env, napi_callback_info info) {
  constexpr double kMaxRumbleMs = 5000.0;  // teto da Gamepad API
  size_t argc = 4;
  napi_value argv[4] = {};
  napi_get_cb_info(env, info, &argc, argv, nullptr, nullptr);
  double args[4] = {-1, 0, 0, 0};
  for (size_t i = 0; i < argc && i < 4; ++i) napi_get_value_double(env, argv[i], &args[i]);

  bool started = false;
  if (args[0] >= 0 && args[0] < static_cast<double>(g_gamepads.size())) {
    const Uint32 ms = args[3] > 0 ? static_cast<Uint32>(std::min(args[3], kMaxRumbleMs)) : 0;
    started = SDL_RumbleGamepad(g_gamepads[static_cast<size_t>(args[0])],
                                rumbleLevel(args[1]), rumbleLevel(args[2]), ms);
  }
  napi_value out = nullptr;
  napi_get_boolean(env, started, &out);
  return out;
}

// Janela sem foco não vibra (o browser também para o efeito).
void stopAllRumble() {
  for (SDL_Gamepad* pad : g_gamepads) SDL_RumbleGamepad(pad, 0, 0, 0);
}

}  // namespace

void registerInput(napi_env env, SDL_Window* window) {
  g_window = window;
  napi_value global = nullptr;
  napi_get_global(env, &global);
  napi_value input = njs::makeObject(env);
  njs::setMethod(env, input, "getGamepads", jsGetGamepads);
  njs::setMethod(env, input, "setPointerLock", jsSetPointerLock);
  njs::setMethod(env, input, "rumble", jsRumble);
  napi_set_named_property(env, global, "__cortexInput", input);
}

bool handleSdlInputEvent(napi_env env, const SDL_Event& event) {
  switch (event.type) {
    case SDL_EVENT_KEY_DOWN:
      dispatchKeyEvent(env, event.key, true);
      return true;
    case SDL_EVENT_KEY_UP:
      dispatchKeyEvent(env, event.key, false);
      return true;
    case SDL_EVENT_MOUSE_BUTTON_DOWN:
      dispatchPointerEvent(env, "pointerdown", event.button);
      return true;
    case SDL_EVENT_MOUSE_BUTTON_UP:
      dispatchPointerEvent(env, "pointerup", event.button);
      return true;
    case SDL_EVENT_MOUSE_MOTION:
      dispatchMotionEvent(env, event.motion);
      return true;
    case SDL_EVENT_MOUSE_WHEEL:
      dispatchWheelEvent(env, event.wheel);
      return true;
    case SDL_EVENT_WINDOW_FOCUS_LOST:
      stopAllRumble();
      dispatchBlurEvent(env);
      return true;
    case SDL_EVENT_GAMEPAD_ADDED:
      openGamepad(event.gdevice.which);
      return true;
    case SDL_EVENT_GAMEPAD_REMOVED:
      closeGamepad(event.gdevice.which);
      return true;
    default:
      return false;
  }
}

void closeGamepads() {
  for (SDL_Gamepad* pad : g_gamepads) SDL_CloseGamepad(pad);
  g_gamepads.clear();
}

}  // namespace shims

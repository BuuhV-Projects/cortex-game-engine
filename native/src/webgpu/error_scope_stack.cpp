#include "error_scope_stack.h"

namespace webgpu {

std::string ErrorScopeStack::pop() {
  if (slots_.empty()) return {};
  std::string message = std::move(slots_.back().message);
  slots_.pop_back();
  return message;
}

bool ErrorScopeStack::record(const std::string& message) {
  for (auto it = slots_.rbegin(); it != slots_.rend(); ++it) {
    if (!it->validation) continue;
    if (it->message.empty()) it->message = message;
    return true;
  }
  return false;
}

ErrorScopeStack& hostErrorScopes() {
  static ErrorScopeStack stack;
  return stack;
}

}  // namespace webgpu

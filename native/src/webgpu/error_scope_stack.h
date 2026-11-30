// error_scope_stack — espelho PURO dos escopos de erro que o JS abriu
// (SPEC-0783). Quando o host engole um erro num escopo PRÓPRIO (ex.: o pipeline
// inválido que vira pipeline seguro), grava o erro aqui para o `popErrorScope`
// do JS devolvê-lo — o three marca o material com erro e para de desenhá-lo.
#pragma once

#include <string>
#include <vector>

namespace webgpu {

class ErrorScopeStack {
 public:
  void push(bool validation) { slots_.push_back({validation, {}}); }
  // Desempilha: o erro repassado ao escopo (vazio = nenhum). Sem escopo, vazio.
  std::string pop();
  // Erro de validação engolido pelo host: vai para o escopo de validação mais
  // próximo do topo (o primeiro erro do escopo vence, como no WebGPU). false =
  // nenhum escopo de validação aberto (o erro fica só no log).
  bool record(const std::string& message);

 private:
  struct Slot {
    bool validation;
    std::string message;
  };
  std::vector<Slot> slots_;
};

// A pilha do device do host (um device por processo).
ErrorScopeStack& hostErrorScopes();

}  // namespace webgpu

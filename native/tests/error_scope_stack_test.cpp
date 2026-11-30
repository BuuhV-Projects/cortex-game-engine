// Escopos de erro do host (SPEC-0783): o erro que o host engole num escopo
// próprio chega ao pop do escopo de validação que o JS abriu, uma vez só.
#include "../src/webgpu/error_scope_stack.h"
#include "harness.h"

namespace tests {

void testErrorScopeForwardsToOuterScope() {
  webgpu::ErrorScopeStack stack;
  stack.push(true);
  stack.push(false);  // out-of-memory por cima: não recebe erro de validação
  CHECK(stack.record("primeiro"));
  CHECK(stack.record("segundo"));
  CHECK(stack.pop().empty());
  CHECK(stack.pop() == "primeiro");
  // o escopo seguinte começa limpo
  stack.push(true);
  CHECK(stack.pop().empty());
}

void testErrorScopeWithoutScopeIsDropped() {
  webgpu::ErrorScopeStack stack;
  CHECK(!stack.record("sem escopo"));
  CHECK(stack.pop().empty());
}

}  // namespace tests

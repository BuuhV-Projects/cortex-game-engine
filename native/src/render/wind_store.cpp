// Ver wind_store.h (SPEC-0795).
#include "wind_store.h"

namespace render {

WindStore& windStore() {
  static WindStore instancia;
  return instancia;
}

}  // namespace render

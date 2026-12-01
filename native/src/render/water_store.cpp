// Ver water_store.h (SPEC-0810).
#include "water_store.h"

namespace render {

WaterStore& waterStore() {
  static WaterStore instancia;
  return instancia;
}

}  // namespace render

#!/bin/sh
# Builds the `jsc` shell of the WebKit checkout in /webkit into /out/bin, and
# copies the shared libraries it needs that the runtime image lacks into
# /out/lib.
set -eu

cd /webkit

# The sparse checkout leaves out directories the root CMakeLists.txt expects.
mkdir -p PerformanceTests
[ -f PerformanceTests/CMakeLists.txt ] || : > PerformanceTests/CMakeLists.txt
sed -i '/add_subdirectory(TestWebKitAPI)/d' Tools/CMakeLists.txt

case "$WEBKIT_TAG" in
  Safari-602.* | Safari-603.*)
    # These files use inline Heap functions without including HeapInlines.h.
    for f in Source/JavaScriptCore/heap/EdenGCActivityCallback.cpp \
             Source/JavaScriptCore/heap/FullGCActivityCallback.cpp; do
      sed -i '0,/#include "config.h"/s//#include "config.h"\n#include "HeapInlines.h"/' "$f"
    done
    ;;
  Safari-606.*)
    # GCC 7: in instructionPointer(const PlatformRegisters&), the conversion
    # of the returned values to std::optional is ambiguous.
    sed -i '/^inline std::optional<MacroAssemblerCodePtr<CFunctionPtrTag>> instructionPointer(const PlatformRegisters& regs)$/,/^}$/ s/return MacroAssemblerCodePtr<CFunctionPtrTag>(\(.*\));/return std::optional<MacroAssemblerCodePtr<CFunctionPtrTag>>(MacroAssemblerCodePtr<CFunctionPtrTag>(\1));/' \
      Source/JavaScriptCore/runtime/MachineContext.h
    ;;
esac

# The C loop interpreter (no JIT) works on every architecture, and the bugs
# the bugfix plugins work around are in the parser and bytecode generator.
# Old CMake releases don't have -S/-B.
mkdir /build
cd /build
cmake /webkit -G Ninja \
  -DPORT=JSCOnly \
  -DCMAKE_BUILD_TYPE=Release \
  -DENABLE_JIT=OFF \
  -DENABLE_STATIC_JSC=ON \
  -DENABLE_API_TESTS=OFF \
  -DENABLE_TOOLS=OFF
ninja -C /build jsc

mkdir -p /out/bin /out/lib
strip -o /out/bin/jsc /build/bin/jsc
ldd /out/bin/jsc |
  awk '$3 ~ /^\// { print $3 }' |
  grep -Ev '/(libc|libm|libdl|libpthread|librt|libstdc\+\+|libgcc_s|ld-linux[^/]*)\.so' |
  xargs -r cp -L -t /out/lib

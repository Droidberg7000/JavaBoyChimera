cmake_minimum_required(VERSION 3.10)
project(ChimeraOS_GBC_Microkernel CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_library(chimera_gbc_microkernel SHARED
    src/native/microkernel_core.cpp
    src/native/lr35902_jit.cpp
    src/native/ppu_accelerator.cpp
    src/native/dsp_audio.cpp
)

target_include_directories(chimera_gbc_microkernel PRIVATE include)
target_link_libraries(chimera_gbc_microkernel PRIVATE log)

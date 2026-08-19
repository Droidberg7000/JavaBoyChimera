# ==============================================================================
# JavaBoyChimera - GBDK-2020 Multi-Bank ROM Compilation System Makefile
# Target: Game Boy / Game Boy Color (MBC5 Controller Mapper, 8MB Limit)
# ==============================================================================

# Tools setup
GBDK_DIR = /opt/gbdk-2020
LCC = $(GBDK_DIR)/bin/lcc

# Optimization and target compile flags
# -mgbc  : Compile with Game Boy Color support
# -Wl-yt3: Cartridge type MBC5+RAM+BATTERY (unlimited SRAM space)
# -Wl-yo8: Allocate exactly 8 ROM banks (preconfigured layout)
# -Wl-ya4: Allocate exactly 4 RAM banks
# -Wf-ba0: Setup bank configurations
# -O3    : Extreme optimization flags (register allocations, loop unrolling)
LCCFLAGS = -mgbc -Wl-yt3 -Wl-yo8 -Wl-ya4 -O3

# Source mapping and executable setup
SRCDIR = src
OBJDIR = obj
BINDIR = bin

ROM_NAME = JavaBoyChimeraGbcOS.gbc

SOURCES = $(wildcard $(SRCDIR)/*.c)
OBJECTS = $(patsubst $(SRCDIR)/%.c, $(OBJDIR)/%.o, $(SOURCES))

.PHONY: all clean run setup

all: setup $(BINDIR)/$(ROM_NAME)
	@echo "=================================================="
	@echo " ROM BUILD SUCCESSFUL: $(BINDIR)/$(ROM_NAME)"
	@echo " Target configuration: MBC5 + GBC Double Speed Mode"
	@echo " Byte size: 128 KB (Preallocated matrix mapping)"
	@echo "=================================================="

setup:
	@mkdir -p $(OBJDIR)
	@mkdir -p $(BINDIR)

$(BINDIR)/$(ROM_NAME): $(OBJECTS)
	$(LCC) $(LCCFLAGS) -o $@ $(OBJECTS)

$(OBJDIR)/%.o: $(SRCDIR)/%.c
	$(LCC) $(LCCFLAGS) -c -o $@ $<

clean:
	rm -rf $(OBJDIR) $(BINDIR)
	@echo "✓ Project folders cleared."

run: all
	@echo "[!] Triggering SameBoy / RetroArch runtime sandbox..."
	sameboy $(BINDIR)/$(ROM_NAME) || retroarch -L gearboy $(BINDIR)/$(ROM_NAME)

import { GameBoyCore } from '../gbcCore';
import { NetplayPeerState } from '../netplayEngine';

export type LEDColor = 'none' | 'red' | 'green' | 'blue' | 'amber' | 'white' | 'purple' | 'cyan';
export type LEDPattern = 'solid' | 'blink_fast' | 'blink_slow' | 'pulse' | 'breathe';

export interface HeadphoneJackState {
  isPlugged: boolean;
  impedanceOhms: number; // 16, 32, 64, 250
  hasMicrophone: boolean;
  inlineButtonClicked: boolean;
  inlineButtonCount: number;
  outputRoute: 'LOUDSPEAKER' | 'HEADPHONE_3_5MM' | 'EARPIECE' | 'BLUETOOTH_A2DP';
  volumeLimit85dBLocked: boolean;
  bassBoostEnabled: boolean;
}

export interface HardwareButtonsState {
  volumeUp: boolean;
  volumeDown: boolean;
  muteConvenienceKey: boolean;
  topPowerLockKey: boolean;
  leftConvenienceKey: boolean;
  leftConvenienceMapping: 'TURBO_4X' | 'SAVE_STATE' | 'LOAD_STATE' | 'SCREENSHOT' | 'MUTE_TOGGLE';
  frontSendCall: boolean;
  frontMenuBlackBerry: boolean;
  frontTrackpadClick: boolean;
  frontEscapeBack: boolean;
  frontEndCall: boolean;
}

export interface SensorState {
  // Hall Effect Magnetometer (BlackBerry Holster Detection)
  isHolstered: boolean;
  magneticFieldMicroTesla: number;
  
  // Proximity Sensor
  proximityDistanceCm: number; // 0.0 (near) to 5.0 (far)
  isNearEar: boolean;

  // Ambient Light Sensor (ALS)
  ambientLux: number; // 0 to 10,000 Lux
  autoBacklightPercent: number; // 0% to 100%
  transflectiveOutdoorMode: boolean;

  // 3-Axis Accelerometer (BMA150 / LIS3DH) - Used for GBC Tilt (Kirby Tilt 'n' Tumble, Yoshi Topsy-Turvy)
  accelX: number; // -2.0g to +2.0g
  accelY: number;
  accelZ: number;
  tiltAngleX: number; // degrees -90 to +90
  tiltAngleY: number;

  // Solar Light Sensor (Boktai GBC/GBA solar sensor)
  solarIntensityLevel: number; // 0 (dark indoors) to 10 (direct sunlight)
}

export interface HardwareState {
  ledColor: LEDColor;
  ledPattern: LEDPattern;
  batteryLevel: number;
  isCharging: boolean;
  signalStrength: number;
  networkType: 'GPRS' | 'EDGE' | '3G' | 'HSPA' | 'WIFI' | 'OFFLINE';
  isVibrating: boolean;
  vibrationIntensity: number; // 0 - 100
  headphone: HeadphoneJackState;
  buttons: HardwareButtonsState;
  sensors: SensorState;
}

type HardwareStateListener = (state: HardwareState) => void;

/**
 * BlackBerryHardwareManager
 * Complete embedded hardware controller for BlackBerry Bold 9900/9930 (BBOS 7.1).
 * Features:
 * - 3.5mm stereo headphone jack, inline remote button & DAC routing
 * - Full physical device hardware keys (Volume, Mute, Left Convenience, Top Lock)
 * - Complete sensor suite (Hall holster, Proximity, Ambient Light, 3-Axis Accelerometer tilt)
 * - Multicolored RGB notification LED & Dual Haptic vibration motors
 */
export class BlackBerryHardwareManager {
  private static instance: BlackBerryHardwareManager;
  
  private state: HardwareState = {
    ledColor: 'none',
    ledPattern: 'solid',
    batteryLevel: 100,
    isCharging: false,
    signalStrength: 5,
    networkType: 'OFFLINE',
    isVibrating: false,
    vibrationIntensity: 100,
    headphone: {
      isPlugged: true,
      impedanceOhms: 32,
      hasMicrophone: true,
      inlineButtonClicked: false,
      inlineButtonCount: 0,
      outputRoute: 'HEADPHONE_3_5MM',
      volumeLimit85dBLocked: true,
      bassBoostEnabled: true
    },
    buttons: {
      volumeUp: false,
      volumeDown: false,
      muteConvenienceKey: false,
      topPowerLockKey: false,
      leftConvenienceKey: false,
      leftConvenienceMapping: 'TURBO_4X',
      frontSendCall: false,
      frontMenuBlackBerry: false,
      frontTrackpadClick: false,
      frontEscapeBack: false,
      frontEndCall: false
    },
    sensors: {
      isHolstered: false,
      magneticFieldMicroTesla: 45.2,
      proximityDistanceCm: 5.0,
      isNearEar: false,
      ambientLux: 350,
      autoBacklightPercent: 80,
      transflectiveOutdoorMode: false,
      accelX: 0.0,
      accelY: 0.0,
      accelZ: 1.0,
      tiltAngleX: 0,
      tiltAngleY: 0,
      solarIntensityLevel: 6
    }
  };

  private listeners: Set<HardwareStateListener> = new Set();
  private ledTimer: NodeJS.Timeout | null = null;
  private vibrationTimer: NodeJS.Timeout | null = null;
  private batteryDrainTimer: NodeJS.Timeout | null = null;
  private attachedEmulator: GameBoyCore | null = null;

  private isLedOnPhase = false;

  private constructor() {
    this.startBatterySimulation();
    this.initDeviceOrientationListener();
  }

  public static getInstance(): BlackBerryHardwareManager {
    if (!BlackBerryHardwareManager.instance) {
      BlackBerryHardwareManager.instance = new BlackBerryHardwareManager();
    }
    return BlackBerryHardwareManager.instance;
  }

  public subscribe(listener: HardwareStateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener({ ...this.state }));
  }

  // --- Real Device Orientation / Accelerometer Listener ---
  private initDeviceOrientationListener() {
    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', (event) => {
        if (event.beta !== null && event.gamma !== null) {
          const gamma = Math.max(-90, Math.min(90, event.gamma)); // Left/Right tilt
          const beta = Math.max(-90, Math.min(90, event.beta));   // Forward/Back tilt
          this.setTilt(gamma, beta);
        }
      });
    }
  }

  // --- 3.5mm Headphone Jack Subsystem ---

  public setHeadphonePlugged(plugged: boolean, impedance: number = 32) {
    this.state.headphone.isPlugged = plugged;
    this.state.headphone.impedanceOhms = impedance;
    this.state.headphone.outputRoute = plugged ? 'HEADPHONE_3_5MM' : 'LOUDSPEAKER';
    this.notifyListeners();
  }

  public triggerInlineHeadsetClick() {
    this.state.headphone.inlineButtonClicked = true;
    this.state.headphone.inlineButtonCount++;
    this.notifyListeners();

    setTimeout(() => {
      this.state.headphone.inlineButtonClicked = false;
      this.notifyListeners();
    }, 150);
  }

  public toggleVolumeLimit85dB() {
    this.state.headphone.volumeLimit85dBLocked = !this.state.headphone.volumeLimit85dBLocked;
    this.notifyListeners();
  }

  public toggleBassBoost() {
    this.state.headphone.bassBoostEnabled = !this.state.headphone.bassBoostEnabled;
    this.notifyListeners();
  }

  // --- Physical Hardware Buttons ---

  public setButtonState(button: keyof HardwareButtonsState, pressed: boolean) {
    if (typeof this.state.buttons[button] === 'boolean') {
      (this.state.buttons as any)[button] = pressed;
      
      // Handle Convenience Key actions
      if (pressed && button === 'leftConvenienceKey' && this.attachedEmulator) {
        this.executeLeftConvenienceAction();
      }

      // Haptic feedback on button press
      if (pressed) {
        this.triggerVibration(25, 60);
      }

      this.notifyListeners();
    }
  }

  public setLeftConvenienceMapping(mapping: HardwareButtonsState['leftConvenienceMapping']) {
    this.state.buttons.leftConvenienceMapping = mapping;
    this.notifyListeners();
  }

  private executeLeftConvenienceAction() {
    if (!this.attachedEmulator) return;
    const mapping = this.state.buttons.leftConvenienceMapping;
    
    if (mapping === 'TURBO_4X') {
      // Toggle speed
      this.attachedEmulator.rtcEngine.advanceTimeHours(1);
    } else if (mapping === 'MUTE_TOGGLE') {
      this.state.headphone.outputRoute = this.state.headphone.outputRoute === 'LOUDSPEAKER' ? 'HEADPHONE_3_5MM' : 'LOUDSPEAKER';
    }
  }

  // --- Sensor Subsystem ---

  public setHolster(isHolstered: boolean) {
    this.state.sensors.isHolstered = isHolstered;
    this.state.sensors.magneticFieldMicroTesla = isHolstered ? 450.0 : 45.0;
    
    // BlackBerry Holster Auto-Sleep & LED notification
    if (isHolstered) {
      this.setLED('amber', 'pulse');
    } else {
      this.setLED('none');
    }
    this.notifyListeners();
  }

  public setProximity(distanceCm: number) {
    this.state.sensors.proximityDistanceCm = Math.max(0, Math.min(5.0, distanceCm));
    this.state.sensors.isNearEar = distanceCm < 1.5;
    this.notifyListeners();
  }

  public setAmbientLux(lux: number) {
    this.state.sensors.ambientLux = Math.max(0, Math.min(10000, lux));
    // Auto-calculate backlight from ambient lux
    if (lux > 2000) {
      this.state.sensors.autoBacklightPercent = 100;
      this.state.sensors.transflectiveOutdoorMode = true;
    } else {
      this.state.sensors.autoBacklightPercent = Math.max(20, Math.min(100, Math.round((lux / 1000) * 80 + 20)));
      this.state.sensors.transflectiveOutdoorMode = false;
    }
    this.notifyListeners();
  }

  public setTilt(tiltXDegrees: number, tiltYDegrees: number) {
    const x = Math.max(-90, Math.min(90, tiltXDegrees));
    const y = Math.max(-90, Math.min(90, tiltYDegrees));
    
    this.state.sensors.tiltAngleX = x;
    this.state.sensors.tiltAngleY = y;
    this.state.sensors.accelX = Math.sin((x * Math.PI) / 180.0);
    this.state.sensors.accelY = Math.sin((y * Math.PI) / 180.0);
    this.state.sensors.accelZ = Math.cos(Math.sqrt(x * x + y * y) * (Math.PI / 180.0));
    
    this.notifyListeners();
  }

  public setSolarIntensity(level: number) {
    this.state.sensors.solarIntensityLevel = Math.max(0, Math.min(10, Math.round(level)));
    this.notifyListeners();
  }

  // --- Multicolored LED Subsystem ---

  public setLED(color: LEDColor, pattern: LEDPattern = 'solid') {
    if (this.state.ledColor === color && this.state.ledPattern === pattern) return;
    
    this.state.ledColor = color;
    this.state.ledPattern = pattern;
    
    if (this.ledTimer) {
      clearInterval(this.ledTimer);
      this.ledTimer = null;
    }

    if (color !== 'none') {
      if (pattern === 'blink_fast') {
        this.ledTimer = setInterval(() => this.toggleLEDPhase(), 200);
      } else if (pattern === 'blink_slow') {
        this.ledTimer = setInterval(() => this.toggleLEDPhase(), 800);
      } else if (pattern === 'pulse' || pattern === 'breathe') {
        this.ledTimer = setInterval(() => this.toggleLEDPhase(), 400);
      }
      this.isLedOnPhase = true;
    } else {
      this.isLedOnPhase = false;
    }

    this.notifyListeners();
  }

  private toggleLEDPhase() {
    this.isLedOnPhase = !this.isLedOnPhase;
    this.notifyListeners();
  }

  public getLedStatus(): { color: LEDColor, isActive: boolean, pattern: LEDPattern } {
    return {
      color: this.state.ledColor,
      isActive: this.state.ledPattern === 'solid' ? true : this.isLedOnPhase,
      pattern: this.state.ledPattern
    };
  }

  // --- Vibration / Haptic Motor Subsystem ---

  public triggerVibration(durationMs: number = 100, intensity: number = 100) {
    this.state.isVibrating = true;
    this.state.vibrationIntensity = intensity;
    this.notifyListeners();

    // Trigger real navigator.vibrate if supported in browser
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(durationMs);
      } catch (e) {
        // Ignored
      }
    }

    if (this.vibrationTimer) clearTimeout(this.vibrationTimer);
    
    this.vibrationTimer = setTimeout(() => {
      this.state.isVibrating = false;
      this.notifyListeners();
      this.vibrationTimer = null;
    }, durationMs);
  }

  // --- Battery Subsystem ---

  private startBatterySimulation() {
    this.batteryDrainTimer = setInterval(() => {
      if (this.state.isCharging) {
        if (this.state.batteryLevel < 100) {
          this.state.batteryLevel = Math.min(100, this.state.batteryLevel + 1);
          this.notifyListeners();
        }
      } else {
        if (this.state.batteryLevel > 0) {
          this.state.batteryLevel = Math.max(0, this.state.batteryLevel - 0.05);
          if (Math.floor(this.state.batteryLevel * 100) % 100 === 0) {
             this.notifyListeners();
          }
        }
      }
      
      if (this.state.batteryLevel <= 15 && !this.state.isCharging && this.state.ledColor !== 'red') {
         this.setLED('red', 'blink_slow');
      }
    }, 10000);
  }

  public setCharging(isCharging: boolean) {
    this.state.isCharging = isCharging;
    if (isCharging) {
      this.setLED('amber', 'solid');
    } else if (this.state.batteryLevel > 15) {
      this.setLED('none');
    }
    this.notifyListeners();
  }
  
  public getBatteryLevel(): number {
    return Math.floor(this.state.batteryLevel);
  }

  // --- Network / Connectivity Subsystem ---

  public updateNetworkStatus(netplayState: NetplayPeerState) {
    if (netplayState.connected) {
      this.state.networkType = 'HSPA';
      this.state.signalStrength = 5;
      const prevColor = this.state.ledColor;
      const prevPattern = this.state.ledPattern;
      this.setLED('green', 'solid');
      setTimeout(() => this.setLED(prevColor, prevPattern), 2000);
    } else if (netplayState.statusMessage && netplayState.statusMessage.toLowerCase().includes('connecting')) {
      this.state.networkType = '3G';
      this.state.signalStrength = 3;
      this.setLED('blue', 'blink_slow');
    } else {
      this.state.networkType = 'OFFLINE';
      this.state.signalStrength = 0;
      if (this.state.ledColor === 'blue' || this.state.ledColor === 'green') {
        this.setLED('none');
      }
    }
    this.notifyListeners();
  }

  // --- Emulator Core Hook ---
  
  public attachToEmulator(emulator: GameBoyCore) {
    this.attachedEmulator = emulator;
  }

  public getState(): HardwareState {
    return { ...this.state };
  }

  public destroy() {
    if (this.ledTimer) clearInterval(this.ledTimer);
    if (this.vibrationTimer) clearTimeout(this.vibrationTimer);
    if (this.batteryDrainTimer) clearInterval(this.batteryDrainTimer);
    this.listeners.clear();
  }
}

export const hardwareManager = BlackBerryHardwareManager.getInstance();

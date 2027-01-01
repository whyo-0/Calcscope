(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeCatalog = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const groups = [
    {category:'Resistors',model:'resistor',items:`Fixed resistors
Carbon composition resistors
Carbon film resistors
Metal film resistors
Metal oxide resistors
Thick film resistors
Thin film resistors
Wirewound resistors
Foil resistors
Current-sense resistors
Shunt resistors
Fusible resistors
High-voltage resistors
Precision resistors
Zero-ohm resistors
Variable resistors
Potentiometers
Rheostats
Digital potentiometers
Trimmers
Thermistors (NTC and PTC)
Photoresistors (LDR)
Varistors
Strain gauges`},
    {category:'Capacitors',model:'capacitor',items:`Ceramic capacitors (C0G, X7R, X5R, Y5V)
Electrolytic capacitors
Aluminum electrolytic
Tantalum capacitors
Polymer capacitors
Film capacitors
Polyester capacitors
Polypropylene capacitors
Polystyrene capacitors
Mica capacitors
Paper capacitors
Supercapacitors
Variable capacitors
Trimmer capacitors
Safety capacitors (X and Y)
Feedthrough capacitors
Motor-run capacitors
Motor-start capacitors`},
    {category:'Inductors',model:'inductor',items:`Air-core inductors
Iron-core inductors
Ferrite-core inductors
Powdered-iron inductors
Toroidal inductors
Shielded inductors
Unshielded inductors
Power inductors
RF inductors
Variable inductors
Coupled inductors
Common-mode chokes
Differential-mode chokes
Saturable reactors`},
    {category:'Transformers',items:`Power transformers
Isolation transformers
Autotransformers
Current transformers
Potential transformers
Pulse transformers
RF transformers
Audio transformers
Flyback transformers
Planar transformers
Impedance-matching transformers`},
    {category:'Diodes',items:`PN junction diodes
Rectifier diodes
Switching diodes
Signal diodes
Zener diodes
Schottky diodes
TVS diodes
Avalanche diodes
Tunnel diodes
Varactor diodes
PIN diodes
Laser diodes
LEDs
OLED devices
Infrared LEDs
Photodiodes
Solar cells
Bridge rectifiers`},
    {category:'Transistors',items:`Bipolar junction transistor (NPN)
Bipolar junction transistor (PNP)
Darlington transistor
JFET
MOSFET
Depletion-mode MOSFET
Enhancement-mode MOSFET
IGBT
HEMT
HBT
Phototransistor
Unijunction transistor (UJT)
Programmable unijunction transistor (PUT)`},
    {category:'Thyristors',items:`SCR
TRIAC
DIAC
GTO
IGCT
SIDAC
Silicon-controlled switch (SCS)`},
    {category:'Analog ICs',items:`Operational amplifiers
Instrumentation amplifiers
Comparators
Voltage references
Analog multipliers
Analog switches
Analog multiplexers
Sample-and-hold circuits
Transimpedance amplifiers
Logarithmic amplifiers
Audio amplifiers
Low-noise amplifiers
Variable-gain amplifiers`},
    {category:'Digital ICs',items:`AND gates
OR gates
NOT gates
NAND gates
NOR gates
XOR gates
XNOR gates
Flip-flops
Latches
Counters
Shift registers
Multiplexers
Demultiplexers
Encoders
Decoders
Adders
Subtractors
Digital comparators
Buffers
Bus transceivers`},
    {category:'Processing ICs',items:`Microcontrollers
Microprocessors
CPUs
GPUs
DSPs
FPGAs
CPLDs
ASICs
SoCs
NPUs
Neural processing accelerators
Memory controllers`},
    {category:'Memory ICs',items:`SRAM
DRAM
SDRAM
DDR SDRAM
ROM
PROM
EPROM
EEPROM
NOR Flash
NAND Flash
FRAM
MRAM
ReRAM`},
    {category:'Power Electronics',items:`Linear voltage regulators
Switching voltage regulators
Buck converters
Boost converters
Buck-boost converters
Flyback converters
Forward converters
LLC resonant converters
Charge pumps
DC-DC converters
AC-DC converters
DC-AC inverters
Battery management ICs
Power MOSFET modules
IGBT modules
Gate drivers
Power factor correction controllers
Rectifier modules
Voltage supervisors
Hot-swap controllers
Ideal diode controllers
Electronic circuit breakers`},
    {category:'Environmental Sensors',items:`Temperature sensors
Humidity sensors
Pressure sensors
Barometric sensors
Gas sensors
Air-quality sensors
Smoke sensors
Dust sensors
UV sensors
Light sensors`},
    {category:'Motion and Position Sensors',items:`Accelerometers
Gyroscopes
Magnetometers
IMUs
Hall-effect sensors
Reed sensors
Rotary encoders
Linear encoders
Proximity sensors
Ultrasonic sensors
LiDAR sensors
Radar sensors`},
    {category:'Electrical Sensors',items:`Current sensors
Voltage sensors
Power sensors
Magnetic-field sensors
Frequency sensors
Energy meters
Isolation amplifiers`},
    {category:'Optical Sensors',items:`Photodiodes
Phototransistors
Photointerrupters
Optical encoders
Ambient-light sensors
Color sensors
Infrared receivers`},
    {category:'Electromechanical Components',items:`DC motors
AC motors
Brushless DC motors
Stepper motors
Servo motors
Linear motors
Solenoids
Electromagnetic actuators
Relays
Reed relays
Solid-state relays
Contactors
Mechanical switches
Rotary switches
DIP switches
Push buttons
Toggle switches
Limit switches
Micro switches
Rotary encoders`},
    {category:'Protection and Safety',items:`Glass fuses
Ceramic fuses
Resettable PTC fuses
Thermal fuses
Circuit breakers
MOVs
TVS diodes
ESD protection diodes
Gas discharge tubes
Spark gaps
Surge protectors
Thermal switches
Overcurrent protection ICs
Overvoltage protection ICs
Reverse-polarity protection circuits
Isolation barriers`},
    {category:'Communication and RF',items:`RF amplifiers
Low-noise amplifiers
RF mixers
RF oscillators
Voltage-controlled oscillators
Phase-locked loops
RF filters
Bandpass filters
Low-pass filters
High-pass filters
Band-stop filters
SAW filters
BAW filters
Antennas
Baluns
Directional couplers
RF switches
Attenuators
Circulators
Isolators
Coaxial connectors
Crystal oscillators`},
    {category:'Timing and Frequency',items:`Quartz crystals
Ceramic resonators
MEMS oscillators
Crystal oscillators
Clock generators
Clock buffers
Clock dividers
Frequency synthesizers
Timers
Watchdog timers
Real-time clocks
Delay lines`},
    {category:'Display and Human Interface',items:`LCD displays
OLED displays
TFT displays
E-paper displays
Seven-segment displays
Dot-matrix displays
LED indicators
Touchscreens
Capacitive touch controllers
Resistive touch controllers
Haptic drivers
Piezoelectric buzzers
Speakers
Microphones`},
    {category:'PCB and Interconnection',items:`Through-hole components
Surface-mount components
Pin headers
Female headers
Terminal blocks
Screw terminals
JST connectors
Molex connectors
USB connectors
HDMI connectors
Ethernet connectors
FFC/FPC connectors
Board-to-board connectors
Edge connectors
Test points
Sockets
IC sockets
Wire-to-board connectors
Ribbon cables
Coaxial cables`},
    {category:'Semiconductor Fabrication and Device Structures',items:`PN junctions
Schottky junctions
MOS capacitors
MOSFET structures
CMOS structures
NMOS devices
PMOS devices
FinFETs
Gate-all-around FETs
Bipolar transistors
Silicon-on-insulator devices
Power semiconductor devices
Photonic integrated devices
MEMS structures
ESD protection structures
Semiconductor diodes
Resistor structures
Capacitor structures`}
  ];

  const familyModels = {
    'Resistors': {
      principle:'An approximately ohmic element converts electrical energy to heat. Resistance may depend on temperature, voltage, illumination, strain, or wiper position for specialized families.',
      equations:'Ohm law: V = I R. Dissipation: P = V I = I²R = V²/R. Temperature coefficient: R(T) ≈ R₀[1 + α(T − T₀)] for a small temperature range.',
      equivalent:'Ideal R with construction-dependent lead inductance and parasitic capacitance; specialized families may require a temperature, light, voltage, strain, or wiper model.',
      characteristics:'Resistance, tolerance, temperature coefficient, noise, voltage coefficient, pulse behavior, working voltage, power rating and package are defined by the exact part.',
      frequency:'Ideal resistance is frequency independent. Real parasitic L/C, skin effect and construction cause frequency-dependent impedance.',
      power:'Use P = I²R or V²/R for the ideal element; verify temperature derating, pulse energy and working-voltage limits from the exact datasheet.',
      example:'A 1 kΩ ideal resistor across 5 V draws 5 mA and dissipates 25 mW.',
      circuit:'Voltage divider, pull-up/down, current limiting, RC timing, bias network or current sensing.'
    },
    'Capacitors': {
      principle:'Stores electric-field energy. Capacitance and losses depend on dielectric, applied voltage, temperature, frequency, aging and construction.',
      equations:'i = C dv/dt. Ideal impedance: Z = 1/(jωC). Stored energy: E = ½CV². Series/parallel combinations depend on the topology.',
      equivalent:'Ideal C with ESR, ESL, leakage resistance and dielectric absorption; parameters vary strongly with technology and operating conditions.',
      characteristics:'Capacitance, tolerance, voltage coefficient, dielectric, ESR, ESL, ripple-current rating, leakage, temperature behavior, aging and polarity depend on the exact part.',
      frequency:'Self-resonance follows the interaction of C and ESL. Above resonance a real component is inductive; ESR and dielectric loss vary with frequency.',
      power:'Check ripple-current heating (I_RMS²·ESR), voltage derating, surge current and temperature limits for the exact capacitor.',
      example:'A 1 µF ideal capacitor at 1 kHz has |Z| ≈ 159 Ω.',
      circuit:'Decoupling, coupling, RC filters, timing, energy storage or snubbers; safety and motor-start use require the specified safety class.'
    },
    'Inductors': {
      principle:'Stores magnetic-field energy; inductance depends on turns, core, geometry, current, frequency and magnetic material. Some families couple multiple windings.',
      equations:'v = L di/dt. Ideal impedance: Z = jωL. Stored energy: E = ½LI². Coupled coils use v₁ = L₁ di₁/dt + M di₂/dt.',
      equivalent:'Ideal L with winding DCR, core loss and parasitic capacitance; saturation, coupling and frequency-dependent losses may need nonlinear models.',
      characteristics:'Inductance, tolerance, DCR, saturation current, RMS current, core material, Q, shielding and self-resonant frequency are part-specific.',
      frequency:'Self-resonance, Q and core losses determine the usable band; a coupled/common-mode component needs a multi-winding model.',
      power:'Copper loss is approximately I_RMS²·DCR; check saturation, temperature rise, core loss and manufacturer current derating.',
      example:'A 10 mH ideal inductor at 1 kHz has |Z| ≈ 62.8 Ω.',
      circuit:'Buck/boost energy storage, LC filters, RF matching, chokes and transformer/coupled-inductor networks.'
    },
    'Transformers': {
      principle:'Transfers energy through magnetic coupling between windings. Turns ratio, coupling, core and frequency determine behavior.',
      equations:'Ideal transformer: V₁/V₂ = N₁/N₂ and I₁/I₂ = N₂/N₁. Real models include magnetizing/leakage inductance and winding resistance.',
      equivalent:'Coupled inductors plus winding resistances, leakage inductances, magnetizing branch and core-loss representation.',
      characteristics:'Turns ratio, isolation rating, winding resistance, leakage, magnetizing inductance, insulation, power and frequency range require the exact part.',
      frequency:'Leakage inductance, winding capacitance and core loss bound the usable frequency; behavior is construction-specific.',
      power:'Observe VA rating, winding RMS current, core saturation, temperature rise and isolation limits from the datasheet.',
      example:'An ideal 2:1 turns ratio transforms 12 V RMS to 6 V RMS at the secondary under the ideal model.',
      circuit:'Isolation supply, flyback/forward converter, current sensing, audio coupling or impedance matching.'
    },
    'Diodes': {
      principle:'A semiconductor junction conducts asymmetrically; operation may be rectifying, clamping, emitting, sensing, tuning or avalanche-based.',
      equations:'A simplified PN junction follows I ≈ I_S(exp(V_D/(nV_T)) − 1). This is not a universal model for every diode technology or operating regime.',
      equivalent:'Topology-specific junction model with series resistance, junction capacitance, leakage, charge storage and thermal behavior as needed.',
      characteristics:'Forward/reverse voltage, leakage, recovery, capacitance, surge current, optical output/response and power ratings vary by exact device.',
      frequency:'Junction capacitance and reverse-recovery charge matter in switching/RF use; optical devices have wavelength and response-band specifications.',
      power:'Estimate V_F·I_F only within the model’s valid region; verify thermal derating, pulse and reverse ratings in the exact datasheet.',
      example:'A bridge rectifier uses four diodes to provide full-wave rectification; drop and ripple depend on load and device choice.',
      circuit:'Rectifier, clamp, flyback path, voltage reference, RF detector, optical emitter/receiver or solar energy conversion.'
    },
    'Transistors': {
      principle:'A controlled semiconductor device provides amplification or switching. BJT, JFET, MOSFET, IGBT and specialized structures have different charge/control mechanisms.',
      equations:'Illustrative models only: BJT forward-active Ic ≈ βIb; long-channel MOSFET saturation Id ≈ ½μCox(W/L)(VGS−Vth)². Neither is universal or production-accurate.',
      equivalent:'Use a technology- and operating-region-specific large-signal model plus capacitances, resistances, charge storage and thermal effects.',
      characteristics:'Pinout, safe operating area, breakdown, gain/threshold, on-resistance, capacitance, switching charge and thermal limits require the exact datasheet.',
      frequency:'Gain-bandwidth, transition frequency, capacitances and switching charge are device- and bias-dependent.',
      power:'Check safe operating area, junction temperature, transient thermal impedance, switching loss and heat sinking from the selected device data.',
      example:'A low-side MOSFET switch needs a gate-drive level and load/flyback path matched to the specific transistor.',
      circuit:'Common-emitter/source amplifier, switch, current mirror, motor drive, synchronous converter or RF gain stage.'
    },
    'Thyristors': {
      principle:'Regenerative semiconductor switches latch into conduction after triggering and turn off according to device-specific current/commutation conditions.',
      equations:'No single static equation describes the family. Model trigger, latching/holding current, on-state drop and commutation for the selected device.',
      equivalent:'Switching/latching model with trigger behavior, on-state drop, leakage and thermal/commutation constraints.',
      characteristics:'Gate trigger, latching/holding current, blocking voltage, commutation, surge and thermal ratings are part-specific.',
      frequency:'Turn-on/turn-off and commutation times constrain switching frequency; consult device data and circuit conditions.',
      power:'Conduction and switching losses plus surge/thermal limits must be evaluated using the exact device datasheet.',
      example:'An SCR phase-control circuit delays gate firing relative to the AC waveform; mains safety isolation is essential.',
      circuit:'Controlled rectifier, AC power control, crowbar protection or high-power switching.'
    },
    'Analog ICs': {
      principle:'An integrated analog block implements a specific transfer function or interface; internal topology, stability and limits vary by part.',
      equations:'For an ideal op-amp with negative feedback, V+ ≈ V− and input currents ≈ 0 only within linear operation and bandwidth. Other ICs need their functional equations.',
      equivalent:'Functional block plus finite input/output impedance, offset, noise, bias, bandwidth, slew and saturation limits from the selected device.',
      characteristics:'Supply range, offset, bias, noise, common-mode range, output swing, stability and bandwidth are part-specific.',
      frequency:'Open-loop gain/phase and stability compensation determine closed-loop bandwidth; use the exact datasheet curves/model.',
      power:'Check supply current, output loading, package dissipation, thermal resistance and absolute maximum ratings.',
      example:'An inverting amplifier uses gain −Rf/Rin under ideal linear assumptions; verify real bandwidth, swing and stability.',
      circuit:'Amplifier, comparator, active filter, instrumentation front end, sensor interface or analog switching.'
    },
    'Digital ICs': {
      principle:'Implements logic, state storage or data routing using specified logic levels and timing.',
      equations:'Combinational functions use Boolean algebra; sequential behavior uses state-transition equations and clocked timing constraints.',
      equivalent:'Logic/state-machine abstraction with input thresholds, output drive, propagation delay, setup/hold and clock-to-output behavior.',
      characteristics:'Supply range, thresholds, drive, propagation delay, fanout, timing, power and package pinout are device-specific.',
      frequency:'Maximum clock/data rates depend on timing arcs, loading, setup/hold and board interconnect; use the exact datasheet.',
      power:'Dynamic CMOS power is approximately P ≈ α C V² f, plus leakage and short-circuit current; parameters are technology-specific.',
      example:'A 2-input AND truth table is Y=A·B; a real gate’s delay and voltage levels depend on its logic family.',
      circuit:'Logic decode, state machine, counter, register pipeline, bus interface or data-path operation.'
    },
    'Processing ICs': {
      principle:'Programmable or fixed digital compute engines execute instruction, signal-processing, parallel or configured logic workloads.',
      equations:'No family-wide equation; behavior is described by instruction/logic semantics, throughput, memory behavior and timing constraints.',
      equivalent:'Architectural block with clock, power, I/O and memory interfaces; implementation-level electrical model is part-specific.',
      characteristics:'Core voltage, clocks, interfaces, memory, power, thermal limits and package pinout depend on the exact device and board.',
      frequency:'Clock and I/O timing limits are specified per device, speed grade and operating conditions.',
      power:'Use vendor power-estimation tools and device thermal data; workload, clock, voltage and cooling affect consumption.',
      example:'An FPGA counter is described by a state transition; actual timing requires synthesis, constraints and device-specific analysis.',
      circuit:'Embedded control, CPU/GPU compute, DSP pipeline, FPGA fabric or integrated SoC system.'
    },
    'Memory ICs': {
      principle:'Stores data using technology-specific cells and access protocols; volatile and nonvolatile families have different retention/write behavior.',
      equations:'Capacity = addressable words × bits per word. Timing and reliability require the selected memory’s AC/DC specifications.',
      equivalent:'Memory-array functional model with timing, protocol and power behavior; cell-level models are process-specific.',
      characteristics:'Capacity, organization, access time, voltage, retention, endurance, refresh and interface are part-specific.',
      frequency:'Interface speed, setup/hold, latency and refresh constraints come from the datasheet and controller timing.',
      power:'Active, standby, refresh and write-energy values are vendor- and mode-specific.',
      example:'A memory controller must meet the chosen SDRAM part’s initialization and timing sequence.',
      circuit:'Firmware storage, working memory, frame buffer, cache, nonvolatile configuration or data logging.'
    },
    'Power Electronics': {
      principle:'Converts, regulates, protects or switches electrical power using a topology and control law.',
      equations:'Ideal buck in continuous conduction: Vout ≈ D·Vin. Real conversion adds losses, ripple, dynamics and component parasitics.',
      equivalent:'Switching topology plus device losses, magnetics, control loop, parasitics and protection behaviors.',
      characteristics:'Input/output range, current, switching frequency, efficiency, thermal, isolation and protection ratings are topology/part-specific.',
      frequency:'Switching frequency, control-loop bandwidth, EMI and magnetics determine response; assess the exact controller and design.',
      power:'Check semiconductor, magnetic and thermal losses; verify current limits, SOA, cooling and fault behavior.',
      example:'For an ideal 12-to-5 V buck, duty ratio D ≈ 5/12 before real losses and ripple.',
      circuit:'Buck/boost converter, linear regulator, inverter, charger, gate drive, PFC stage or protected supply.'
    },
    'Environmental Sensors': {
      principle:'Transduces an environmental quantity into an electrical signal; the transfer function and calibration vary by sensing principle.',
      equations:'Generic sensor model: y = f(x) + noise; local sensitivity S = dy/dx. Calibration and compensation are device-specific.',
      equivalent:'Sensor transfer function, offset, sensitivity, noise, bandwidth, excitation and interface model from its datasheet.',
      characteristics:'Range, accuracy, resolution, drift, response time, calibration, humidity/temperature dependence and interface are part-specific.',
      frequency:'Measurement bandwidth, response time and filtering depend on sensing physics and packaging.',
      power:'Supply/excitation, warm-up, duty cycle and self-heating must follow the sensor datasheet.',
      example:'A temperature sensor calibration maps output voltage or code to temperature over a specified range.',
      circuit:'Bridge/readout, amplifier, ADC, compensation filter or environmental monitoring node.'
    },
    'Motion and Position Sensors': {
      principle:'Measures acceleration, rotation, field, displacement, proximity or range through inertial, magnetic, optical or acoustic transduction.',
      equations:'Generic measurement y=f(x); inertial sensors may report acceleration a=d²x/dt² and gyro rate ω=dθ/dt, with bias/noise terms.',
      equivalent:'Sensor scale factor, offset, axes, bandwidth, noise, cross-axis response and interface model.',
      characteristics:'Range, sensitivity, noise density, bias, bandwidth, alignment and calibration are model-specific.',
      frequency:'Sample rate and sensor bandwidth must match motion dynamics; filtering, aliasing and group delay matter.',
      power:'Supply, peak current, measurement mode and thermal operating range require the exact part datasheet.',
      example:'An IMU orientation estimate combines calibrated accelerometer and gyroscope measurements; fusion method affects results.',
      circuit:'Sensor bias/readout, ADC or digital bus, filtering, calibration and motion-estimation pipeline.'
    },
    'Electrical Sensors': {
      principle:'Measures current, voltage, power, magnetic field, frequency or energy through a chosen sensing and isolation method.',
      equations:'Examples: P=VI; energy E=∫P dt; current-sense shunt V=IR. Sensor scale, phase and isolation errors are device-specific.',
      equivalent:'Shunt/transformer/Hall/isolated amplifier plus burden, gain, offset, bandwidth and isolation model.',
      characteristics:'Range, accuracy, burden, bandwidth, isolation rating, phase error and overload limits depend on the exact part.',
      frequency:'Bandwidth and phase response depend on sensing principle and isolation/readout path.',
      power:'Respect shunt dissipation, sensor supply, isolation and thermal limits from device data.',
      example:'A 10 mΩ shunt at 2 A develops 20 mV and dissipates 40 mW ideally.',
      circuit:'Current shunt, isolated voltage/current measurement, energy metering or power-monitor front end.'
    },
    'Optical Sensors': {
      principle:'Converts incident light or optical interruption into an electrical signal; wavelength and geometry matter.',
      equations:'Photocurrent is approximately proportional to optical power over a specified range; responsivity Rλ=Iphoto/Popt is device-specific.',
      equivalent:'Photodiode current source with junction capacitance/leakage, or detector-specific phototransistor/optical transfer model.',
      characteristics:'Wavelength sensitivity, responsivity, dark current, field of view, ambient rejection and response time require the exact part.',
      frequency:'Detector capacitance and readout impedance set bandwidth; optical modulation response is device-specific.',
      power:'Check bias, photocurrent, reverse voltage and illumination limits in the datasheet.',
      example:'A transimpedance amplifier converts photodiode current to voltage approximately as Vout=−Iphoto·Rf.',
      circuit:'Photodiode TIA, optical encoder, ambient-light readout or infrared receiver.'
    },
    'Electromechanical Components': {
      principle:'Converts electrical and mechanical energy or provides physical switching/connection; behavior includes motion, friction, inertia and contact effects.',
      equations:'DC motor example: V=Ri+L di/dt+keω; torque τ=kt i. This simplified model does not cover every motor/actuator.',
      equivalent:'Electrical winding plus electromechanical coupling and mechanical inertia, damping, load, contacts or travel limits.',
      characteristics:'Voltage, current, torque, speed, force, travel, duty, contact life and thermal limits vary by part.',
      frequency:'Mechanical bandwidth, winding inductance, commutation and contact bounce constrain response.',
      power:'Check stall current, duty, winding heat, contact ratings and mechanical load; exact ratings are datasheet-specific.',
      example:'A motor driver must handle starting/stall current and provide a suitable commutation/flyback path.',
      circuit:'Motor H-bridge, relay driver, switch input, encoder feedback or actuator position control.'
    },
    'Protection and Safety': {
      principle:'Limits voltage, current, temperature, energy or fault propagation using a specified trigger, clamping, interruption or isolation behavior.',
      equations:'No universal equation. Fuse I²t, clamp voltage, surge waveform and coordination are selected from device curves and system conditions.',
      equivalent:'Stateful/nonlinear protection element with trigger, clamping, interruption, recovery and parasitic behavior.',
      characteristics:'Voltage, current, energy, response time, let-through, clamping, reset behavior and safety certification are part-specific.',
      frequency:'Transient response, parasitic inductance/capacitance and pulse waveform affect protection performance.',
      power:'Evaluate fault energy, pulse rating, thermal clearing and post-event condition using the manufacturer’s curves.',
      example:'A TVS diode is selected by working voltage, clamp voltage, surge waveform and protected load tolerance.',
      circuit:'Input surge clamp, fuse/overcurrent stage, ESD interface protection or reverse-polarity protection.'
    },
    'Communication and RF': {
      principle:'Generates, filters, amplifies, couples, routes or radiates signals at radio or high frequency.',
      equations:'Use complex impedance and S-parameters; matched-load power transfer depends on network and reference impedance.',
      equivalent:'Frequency-dependent network or active RF block with S-parameters, noise, gain, matching and nonlinear limits.',
      characteristics:'Frequency band, gain, noise figure, return loss, isolation, compression, power handling and impedance are part-specific.',
      frequency:'Behavior is inherently frequency-dependent; use measured/vendor S-parameters and the defined reference plane.',
      power:'Respect RF input/output power, linearity, thermal, ESD and antenna exposure constraints.',
      example:'A 50 Ω source/load match is evaluated with return loss and insertion loss over the operating band.',
      circuit:'RF front end, oscillator/PLL, band-pass filter, balun, antenna feed or mixer chain.'
    },
    'Timing and Frequency': {
      principle:'Provides, divides, synchronizes or measures timing/frequency references; stability depends on technology and environment.',
      equations:'Frequency f=1/T. Crystal and resonator networks require equivalent motional RLC plus shunt capacitance.',
      equivalent:'Resonator/oscillator model with motional branch, load capacitance, drive level and temperature/aging effects.',
      characteristics:'Frequency, tolerance, stability, jitter, phase noise, aging, startup and drive level are device-specific.',
      frequency:'Phase noise, jitter, startup and resonance behavior depend on device and circuit loading.',
      power:'Use specified supply, drive level, warm-up and temperature range to avoid overstress or frequency shift.',
      example:'A clock divider by N ideally produces f_out=f_in/N, with jitter and timing limits inherited from the source and divider.',
      circuit:'Crystal oscillator, clock buffer tree, PLL, frequency counter or watchdog/RTC time base.'
    },
    'Display and Human Interface': {
      principle:'Converts electrical control/data into visual, acoustic or tactile output, or detects user input.',
      equations:'Display transfer, pixel timing and electro-optical response depend on technology; no single family-wide equation applies.',
      equivalent:'Functional display/audio/touch block with interface, timing, load, optical/acoustic response and power requirements.',
      characteristics:'Resolution, brightness, contrast, refresh, interface, touch response, acoustic response and supply are part-specific.',
      frequency:'Refresh, pixel clock, touch scan and audio bandwidth limits depend on the selected module/controller.',
      power:'Backlight, display drive, speaker load and haptic current can dominate; use module datasheet values.',
      example:'A seven-segment digit is driven through current-limited segment outputs; scan timing depends on the display and driver.',
      circuit:'Display interface, LED current limiter, touch controller, audio amplifier or haptic driver.'
    },
    'PCB and Interconnection': {
      principle:'Provides electrical/mechanical attachment and signal/power paths; conductor geometry and interfaces affect parasitics and reliability.',
      equations:'First-order trace model includes R, L and C; voltage drop ΔV=IR and resistive loss P=I²R.',
      equivalent:'Contact resistance and interconnect RLC plus transmission-line behavior when electrical length is significant.',
      characteristics:'Pitch, current, voltage, contact resistance, mating cycles, impedance, temperature and environmental ratings are part-specific.',
      frequency:'Controlled impedance, return path, connector transitions, crosstalk and insertion loss matter at high edge rates/RF.',
      power:'Check current per contact, temperature rise, creepage/clearance and wire/trace limits.',
      example:'A 100 mm trace cannot be treated as an ideal wire for sufficiently fast edges; use stackup and geometry.',
      circuit:'Power connector, board-to-board bus, test point, coax/RF link or sensor cable.'
    },
    'Semiconductor Fabrication and Device Structures': {
      principle:'Describes device/material structures and process-level electrical behavior; accurate prediction generally requires process parameters and numerical device simulation.',
      equations:'Poisson and carrier continuity/transport equations form a device-physics basis; compact-model equations are technology-specific.',
      equivalent:'Process/device structure or calibrated compact model; geometry, doping, materials and process corners are required.',
      characteristics:'Dimensions, doping, threshold, mobility, parasitics, breakdown and process variation are fab/process-specific.',
      frequency:'Small-signal capacitances, carrier transport and interconnect parasitics depend on structure, bias and process.',
      power:'Voltage, current density, thermal transport and reliability limits require foundry/process documentation.',
      example:'A CMOS inverter pairs NMOS/PMOS devices; switching point, delay and power depend on transistor sizing and load.',
      circuit:'CMOS inverter, junction test structure, ESD cell, photonic device or MEMS transducer.'
    }
  };

  const modelable = {
    'Resistors': new Set(['Fixed resistors','Carbon composition resistors','Carbon film resistors','Metal film resistors','Metal oxide resistors','Thick film resistors','Thin film resistors','Wirewound resistors','Foil resistors','Current-sense resistors','Shunt resistors','Fusible resistors','High-voltage resistors','Precision resistors']),
    'Capacitors': new Set(['Ceramic capacitors (C0G, X7R, X5R, Y5V)','Electrolytic capacitors','Aluminum electrolytic','Tantalum capacitors','Polymer capacitors','Film capacitors','Polyester capacitors','Polypropylene capacitors','Polystyrene capacitors','Mica capacitors','Paper capacitors','Supercapacitors','Variable capacitors','Trimmer capacitors','Safety capacitors (X and Y)','Feedthrough capacitors','Motor-run capacitors','Motor-start capacitors']),
    'Inductors': new Set(['Air-core inductors','Iron-core inductors','Ferrite-core inductors','Powdered-iron inductors','Toroidal inductors','Shielded inductors','Unshielded inductors','Power inductors','RF inductors'])
  };

  const symbolFor = (category, name) => {
    if (category==='Resistors') return name.includes('Thermistor')?'R(T)':name.includes('Photoresistor')?'R(light)':name==='Varistors'?'VDR':'—/\\/\\/—  R';
    if (category==='Capacitors') return '—| |—  C';
    if (category==='Inductors') return name.includes('Choke')?'coupled L':'—coil—  L';
    if (category==='Transformers') return '—coil‖coil—  T';
    if (category==='Diodes') return name.includes('LED')||name.includes('OLED')?'—|>|— ⇗':'—|>|—  D';
    if (category==='Transistors') return 'Q: BJT/FET symbol varies by polarity and device';
    if (category==='Thyristors') return 'T: gated/latching device symbol varies by family';
    if (category==='Analog ICs') return 'U: functional triangle/block; pins vary';
    if (category==='Digital ICs') return 'U: logic/state block; function-specific symbol';
    if (category==='Processing ICs'||category==='Memory ICs') return 'U: labeled IC block with named interface pins';
    if (category==='Power Electronics') return 'U/Q/D/L: converter/topology-specific symbols';
    if (category.includes('Sensors')) return 'Sensor symbol/port: measurand- and technology-specific';
    if (category==='Electromechanical Components') return 'M/K/S: motor, relay or switch symbol varies';
    if (category==='Protection and Safety') return 'Protection symbol depends on device (F, TVS, GDT, etc.)';
    if (category==='Communication and RF') return 'RF block / filter / antenna symbol depends on function';
    if (category==='Timing and Frequency') return 'Y/X/U: resonator or timing-block symbol';
    if (category==='Display and Human Interface') return 'Display / transducer block symbol varies by device';
    if (category==='PCB and Interconnection') return 'Connector symbol with pin numbering from the footprint';
    return 'Device-structure cross-section; not a circuit symbol';
  };

  const pinInfo = category => ({
    'Resistors':'Two terminals; polarity normally not applicable. Tapped/variable and sensor types have additional or state-dependent terminals.',
    'Capacitors':'Two terminals; polarity depends on technology (for example many electrolytics are polarized). Pin/terminal details are part-specific.',
    'Inductors':'Two terminals for a single winding; coupled devices/chokes expose multiple winding terminals.',
    'Transformers':'Two or more winding pairs; pin numbering, phase dots and isolation depend on the exact device.',
    'Diodes':'Usually anode and cathode; bridge, optical and multi-junction devices can have additional terminals.',
    'Transistors':'Terminal count and naming vary: BJT C/B/E; MOSFET G/D/S (often body); specialized devices differ.',
    'Thyristors':'Main terminals and one or more gate/control pins depend on the family.',
    'Analog ICs':'Pinout is device-specific; amplifier examples commonly expose inputs, output and supply pins.',
    'Digital ICs':'Pin count, logic function, power and interface pins are exact-part/package specific.',
    'Processing ICs':'Large device-specific pinout; package, power, clocks, memory and I/O are documented in the exact datasheet.',
    'Memory ICs':'Address/data/control/supply pins vary by memory type, density and interface.',
    'Power Electronics':'Switch, power, control and protection pins vary by topology/controller.',
    'Environmental Sensors':'Analog, digital or bridge/interface pins vary by sensing principle and device.',
    'Motion and Position Sensors':'Axes, power and analog/digital interface pins are part-specific.',
    'Electrical Sensors':'Sensed conductors/terminals and output/interface pins depend on isolation and sensing method.',
    'Optical Sensors':'Photodetector terminals or module power/data pins vary by device.',
    'Electromechanical Components':'Coil, contact, phase, motor, actuator or switch terminal arrangement depends on part.',
    'Protection and Safety':'Series/shunt terminals or isolation connections depend on protection technology.',
    'Communication and RF':'RF ports, control/supply pins and reference impedance are device-specific.',
    'Timing and Frequency':'Resonator pins or oscillator clock/supply/output pins depend on the selected device.',
    'Display and Human Interface':'Power, data, backlight, audio or touch pins depend on module and controller.',
    'PCB and Interconnection':'Exact pin numbering and footprint must match the connector datasheet/drawing.',
    'Semiconductor Fabrication and Device Structures':'Device terminals/electrodes are structure- and process-specific.'
  })[category] || 'Terminal configuration requires the selected device datasheet.';

  const applications = (model, item) => model.circuit + ' Family example: ' + item + '.';
  function genericPinCount(category,name) {
    if(category==='Resistors')return /potentiometer|trimmer/i.test(name)?3:2;
    if(category==='Capacitors')return 2;
    if(category==='Inductors')return /coupled|common-mode|differential-mode/i.test(name)?4:2;
    if(category==='Transformers')return /autotransformer/i.test(name)?3:4;
    if(category==='Diodes')return /bridge rectifier/i.test(name)?4:2;
    if(category==='Transistors')return /mosfet|fet|hemt/i.test(name)?4:3;
    if(category==='Thyristors')return /diac|sidac/i.test(name)?2:3;
    if(category==='Analog ICs')return 5;
    if(category==='Digital ICs')return /^(NOT gate)$/i.test(name)?2:/^(AND|OR|NAND|NOR|XOR|XNOR) gates$/i.test(name)?3:5;
    if(category==='Processing ICs'||category==='Memory ICs')return 8;
    if(category==='Power Electronics')return 4;
    if(category==='Environmental Sensors'||category==='Optical Sensors')return 3;
    if(category==='Motion and Position Sensors'||category==='Electrical Sensors')return 4;
    if(category==='Electromechanical Components')return 4;
    if(category==='Protection and Safety')return /IC|barrier/i.test(name)?3:2;
    if(category==='Communication and RF')return /antenna|connector|coaxial/i.test(name)?2:4;
    if(category==='Timing and Frequency')return 4;
    if(category==='Display and Human Interface')return 6;
    if(category==='PCB and Interconnection')return 4;
    if(category==='Semiconductor Fabrication and Device Structures')return 3;
    return 2;
  }
  const entries = [];
  for (const group of groups) {
    const model = familyModels[group.category];
    if (!model) throw new Error('Missing family-level catalog guidance for ' + group.category);
    for (const name of group.items.split('\n').map(item=>item.trim()).filter(Boolean)) {
      entries.push({
        name,category:group.category,classification:group.category+' · '+name,genericPinCount:genericPinCount(group.category,name),
        idealType:modelable[group.category]&&modelable[group.category].has(name)?group.model:null,
        electricalSymbol:group.model==='resistor'?'R':group.model==='capacitor'?'C':group.model==='inductor'?'L':group.category==='Diodes'?'D':group.category==='Transistors'?'Q':group.category==='Analog ICs'||group.category==='Digital ICs'?'U':group.category==='Transformers'?'T':group.category.includes('Sensors')?'S':'device-family symbol varies',
        physicalAppearance:'Package, size, markings, leads and mounting style vary by construction and exact manufacturer part. Select an exact MPN/datasheet or package drawing for a reliable physical description.',
        schematicSymbol:symbolFor(group.category,name),pinConfiguration:pinInfo(group.category),
        operatingPrinciple:model.principle,equations:model.equations,equivalentCircuit:model.equivalent,
        electricalCharacteristics:model.characteristics,frequencyResponse:model.frequency,voltageCurrentLimits:'Exact maximum ratings, operating range and derating are manufacturer- and part-specific. Select an exact MPN and use its current datasheet; no rating is inferred here.',
        powerDissipation:model.power,simulationModel:modelable[group.category]&&modelable[group.category].has(name)?'Available as an ideal '+group.model+' in the schematic DC solver only. Parasitics, tolerance and technology-specific effects are not simulated.':'Reference entry only; no circuit simulation model is implemented for this family.',
        spiceImplementation:'No generic SPICE model is bundled. Obtain the exact manufacturer .MODEL/.SUBCKT model and review its license and simulator compatibility.',
        applications:applications(model,name),failureModes:'Failure modes and safe operating area depend on the selected device, application and stress. Consult manufacturer reliability notes; inspect for overheating, overstress, aging or mechanical damage as appropriate.',
        exampleCircuits:model.example,practicalCalculations:model.example,
        datasheetSpecifications:'Not specified at family level. Add an exact manufacturer part number and datasheet to record verified ratings, pinout, limits and model provenance.'
      });
    }
  }
  const categories = groups.map(group=>({name:group.category,count:entries.filter(entry=>entry.category===group.category).length}));
  function search(query='',category=''){
    const text=String(query).trim().toLowerCase();
    return entries.filter(entry=>(!category||entry.category===category)&&(!text||(entry.name+' '+entry.category).toLowerCase().includes(text)));
  }
  return { categories, entries, search };
});

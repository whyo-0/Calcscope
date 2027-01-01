(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeCPU8 = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const MEMORY_SIZE = 256;
  const OPCODES = Object.freeze({
    LDI: 1, ADD: 2, SUB: 3, AND: 4, OR: 5, XOR: 6,
    LOAD: 7, STORE: 8, JMP: 9, JZ: 10, OUT: 11, HALT: 12
  });
  const NAMES = Object.fromEntries(Object.entries(OPCODES).map(([name, code]) => [code, name]));

  function byte(value, name) {
    if (!Number.isInteger(value) || value < 0 || value > 255) {
      throw new Error(name + ' must be an integer from 0 to 255.');
    }
    return value;
  }

  function register(value) {
    if (!Number.isInteger(value) || value < 0 || value > 3) {
      throw new Error('Register index must be an integer from R0 to R3.');
    }
    return value;
  }

  function assemble(instructions) {
    if (!Array.isArray(instructions) || !instructions.length || instructions.length * 3 > MEMORY_SIZE) {
      throw new Error('Program must contain 1 to 85 instructions.');
    }
    const program = new Uint8Array(instructions.length * 3);
    instructions.forEach((instruction, index) => {
      const op = instruction && OPCODES[instruction.op];
      if (!op) throw new Error('Unsupported instruction at index ' + index + '.');
      let a = 0, b = 0;
      if (instruction.op === 'LDI') { a = register(instruction.register); b = byte(instruction.value, 'Immediate value'); }
      else if (['ADD', 'SUB', 'AND', 'OR', 'XOR'].includes(instruction.op)) {
        a = register(instruction.destination); b = register(instruction.source);
      } else if (instruction.op === 'LOAD') { a = register(instruction.register); b = byte(instruction.address, 'Memory address'); }
      else if (instruction.op === 'STORE') { a = register(instruction.register); b = byte(instruction.address, 'Memory address'); }
      else if (instruction.op === 'JMP' || instruction.op === 'JZ') a = byte(instruction.address, 'Jump address');
      else if (instruction.op === 'OUT') a = register(instruction.register);
      const offset = index * 3;
      program[offset] = op; program[offset + 1] = a; program[offset + 2] = b;
    });
    return program;
  }

  function disassemble(program) {
    const bytes = Array.from(program || []);
    if (!bytes.length || bytes.length % 3 !== 0 || bytes.length > MEMORY_SIZE) {
      throw new Error('Program byte count must be a nonzero multiple of three, up to 255 bytes.');
    }
    const lines = [];
    for (let i = 0; i < bytes.length; i += 3) {
      const op = NAMES[bytes[i]];
      if (!op) throw new Error('Unknown opcode at address ' + i + '.');
      const a = bytes[i + 1], b = bytes[i + 2];
      const text = op === 'LDI' ? 'R' + a + ', ' + b
        : ['ADD', 'SUB', 'AND', 'OR', 'XOR'].includes(op) ? 'R' + a + ', R' + b
        : op === 'LOAD' ? 'R' + a + ', [' + b + ']'
        : op === 'STORE' ? '[' + b + '], R' + a
        : op === 'JMP' || op === 'JZ' ? String(a)
        : op === 'OUT' ? 'R' + a : '';
      lines.push({ address: i, text: (i.toString(16).padStart(2, '0').toUpperCase()) + ': ' + op + (text ? ' ' + text : '') });
    }
    return lines;
  }

  function createCpu(programBytes) {
    const program = Uint8Array.from(programBytes || []);
    disassemble(program);
    const memory = new Uint8Array(MEMORY_SIZE);
    let registers, pc, zero, carry, halted, cycles, output;

    function reset() {
      memory.fill(0);
      memory.set(program);
      registers = new Uint8Array(4);
      pc = 0; zero = false; carry = false; halted = false; cycles = 0; output = [];
      return snapshot();
    }

    function snapshot() {
      return {
        pc, registers: Array.from(registers), zero, carry, halted, cycles,
        output: output.slice(), memory: Array.from(memory)
      };
    }

    function step() {
      if (halted) return snapshot();
      if (pc + 2 >= MEMORY_SIZE) throw new Error('Program counter reached a truncated instruction at address ' + pc + '.');
      const address = pc, opcode = memory[pc], a = memory[pc + 1], b = memory[pc + 2];
      pc = (pc + 3) & 255;
      const op = NAMES[opcode];
      if (!op) throw new Error('Unknown opcode ' + opcode + ' at address ' + address + '.');
      const setAluResult = value => {
        registers[a] = value & 255;
        zero = registers[a] === 0;
        carry = value < 0 || value > 255;
      };
      if (op === 'LDI') { register(a); registers[a] = b; }
      else if (op === 'ADD') { register(a); register(b); setAluResult(registers[a] + registers[b]); }
      else if (op === 'SUB') { register(a); register(b); setAluResult(registers[a] - registers[b]); }
      else if (op === 'AND') { register(a); register(b); setAluResult(registers[a] & registers[b]); }
      else if (op === 'OR') { register(a); register(b); setAluResult(registers[a] | registers[b]); }
      else if (op === 'XOR') { register(a); register(b); setAluResult(registers[a] ^ registers[b]); }
      else if (op === 'LOAD') { register(a); registers[a] = memory[b]; }
      else if (op === 'STORE') { register(a); memory[b] = registers[a]; }
      else if (op === 'JMP') pc = a;
      else if (op === 'JZ' && zero) pc = a;
      else if (op === 'OUT') { register(a); output.push(registers[a]); }
      else if (op === 'HALT') halted = true;
      cycles++;
      return snapshot();
    }

    function run(maxSteps) {
      const limit = maxSteps === undefined ? 1000 : maxSteps;
      if (!Number.isInteger(limit) || limit < 1 || limit > 10000) {
        throw new Error('Run limit must be an integer from 1 to 10000 instructions.');
      }
      let executed = 0;
      while (!halted && executed < limit) { step(); executed++; }
      if (!halted) throw new Error('Program exceeded the ' + limit + '-instruction run limit.');
      return snapshot();
    }

    reset();
    return { reset, step, run, snapshot, disassemble: () => disassemble(program) };
  }

  return { OPCODES, assemble, disassemble, createCpu };
});

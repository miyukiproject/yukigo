<template>
  <div class="flex flex-col w-full gap-4">
    <!-- Parser Selector -->
    <div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
      <!-- Desktop: Buttons -->
      <div class="hidden sm:flex gap-3">
        <button
          v-for="lang in languages"
          :key="lang.value"
          @click="switchLanguage(lang.value)"
          :class="[
            'px-4 py-2 rounded-full font-semibold transition-all duration-200 border backdrop-blur',
            selectedLanguage === lang.value
              ? 'bg-gradient-to-r from-primary to-purple-500 text-white border-transparent shadow-[0_8px_24px_rgba(59,130,246,0.35)] scale-[1.02]'
              : 'bg-white/10 text-gray-200 border-white/15 hover:bg-white/15 hover:border-white/25 hover:shadow-[0_6px_18px_rgba(0,0,0,0.25)]',
          ]">
          {{ lang.label }}
        </button>
      </div>

      <!-- Mobile: Select -->
      <select
        v-model="selectedLanguage"
        @change="switchLanguage(selectedLanguage)"
        class="sm:hidden px-4 py-2 rounded-full border border-white/20 bg-[#16181d]/80 text-gray-100 font-semibold cursor-pointer focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/50 backdrop-blur">
        <option v-for="lang in languages" :key="lang.value" :value="lang.value">
          {{ lang.label }}
        </option>
      </select>
    </div>

    <!-- Editor and Terminal -->
    <div class="flex flex-col lg:flex-row w-full gap-4 lg:gap-8">
      <div class="w-full lg:w-1/2 h-80 sm:h-96 lg:h-80">
        <Editor v-model="code" :selectedLanguage="selectedLanguage" />
      </div>

      <div class="w-full lg:w-1/2 h-80 sm:h-96 lg:h-80">
        <div
          class="h-full flex flex-col bg-[#1e1e1e] rounded-[14px] overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.25)] font-mono">
          <div
            class="h-8 bg-[#2d2d2d] px-[0.6rem] flex items-center gap-[0.4rem] shrink-0">
            <div class="w-3 h-3 rounded-full bg-red-400" />
            <div class="w-3 h-3 rounded-full bg-yellow-400" />
            <div class="w-3 h-3 rounded-full bg-green-400" />
          </div>

          <div
            ref="terminalBodyRef"
            class="flex-1 p-5 text-[#f0f0f0] overflow-y-auto text-[0.92rem] leading-relaxed scroll-smooth">
            <div
              v-for="(line, i) in commandHistory"
              :key="i"
              :class="[
                'my-[0.4rem] whitespace-pre-wrap break-all',
                line.type === 'input' ? 'text-primary' : 'text-gray-300',
              ]">
              {{ line.text }}
            </div>

            <div class="flex items-center mt-2">
              <span class="text-primary mr-2 select-none text-nowrap">{{
                terminalPrefix || "$"
              }}</span>
              <input
                ref="inputRef"
                v-model="currentCommand"
                @keyup.enter="executeCommand"
                @keydown="navigateHistory"
                :placeholder="languageExamples[selectedLanguage].placeholder || 'doble 4'"
                spellcheck="false"
                autocomplete="off"
                class="bg-transparent border-none text-[#f0f0f0] font-inherit w-full focus:outline-none" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, onMounted, nextTick, watch } from "vue";
import Editor from "./Editor.vue";
import { YukigoHaskellParser } from "yukigo-haskell-parser";
import { prolog } from "yukigo-prolog-parser";
import { YukigoWollokParser } from "yukigo-wollok-parser";

import { Interpreter } from "yukigo";
import {
  isLazyList,
  isRuntimeClass,
  isRuntimeFunction,
  isRuntimeObject,
} from "yukigo-ast";
import { isRuntimePredicate } from "yukigo-ast";
import { isLogicResult } from "yukigo-ast";

const props = defineProps({
  initialCode: {
    type: String,
    default: "doble x = x * 2",
  },
});

// Language configuration
const languages = [
  { value: "haskell", label: "Haskell" },
  { value: "prolog", label: "Prolog" },
  { value: "wollok", label: "Wollok" },
];

const languageExamples = {
  haskell: {
    code: "doble x = x * 2",
    parser: new YukigoHaskellParser(),
    interpreterConfig: {
      lazyLoading: true,
      outputMode: "first",
    },
    prefix: null,
    placeholder: "doble 4",
    prefixRemover: /^\$ /
  },
  prolog: {
    code: "padre(tom, bob).\npadre(tom, liz).\nabuelo(X, Y) :- padre(X, Z), padre(Z, Y).",
    // A language definition: the core adds the std and the semantics.
    language: prolog,
    parser: prolog.syntax,
    runOptions: { outputMode: "all" },
    prefix: "?-",
    placeholder: "padre(tom, X)",
    prefixRemover: /^\?\-\s*/
  },
  wollok: {
    code: `object pepita {
  var energy = 100
  method fly(meters) {
    energy = energy - meters
  }
  method energy() = energy
}`,
    parser: new YukigoWollokParser(),
    interpreterConfig: {
      lazyLoading: false,
      outputMode: "first",
    },
    prefix: null,
    placeholder: "pepita.energy()",
    prefixRemover: /^\$ /
  },
};

const selectedLanguage = ref("haskell");
const code = ref(props.initialCode);
const commandHistory = ref([
  { type: "output", text: "Yukigo REPL v0.1.0 — Try a command!" },
]);
const currentCommand = ref("");
const historyIndex = ref(-1);

const inputRef = ref(null);
const terminalBodyRef = ref(null);
const compilationError = ref(null);
const terminalPrefix = ref(null);

const currentParser = shallowRef(new YukigoHaskellParser());
const currentInterpreterConfig = shallowRef({
  lazyLoading: true,
  outputMode: "first",
});
const interpreterInstance = shallowRef(null);

watch(
  [code, currentParser],
  ([newCode, parser]) => {
    try {
      const programAst = parser.parse(newCode);

      const { language, runOptions } = languageExamples[selectedLanguage.value];
      interpreterInstance.value = language
        ? new Interpreter(language, programAst, runOptions)
        : new Interpreter(programAst, currentInterpreterConfig.value);

      compilationError.value = null;

      console.log(
        "[Yukigo] Interpreter rebuilt successfully.",
        currentInterpreterConfig.value
      );
    } catch (err) {
      interpreterInstance.value = null;
      compilationError.value = err.message;
      console.warn("[Yukigo] Compilation error:", err.message);
    }
  },
  { immediate: true }
);

function switchLanguage(lang) {
  selectedLanguage.value = lang;
  const example = languageExamples[lang];

  currentParser.value = example.parser;
  currentInterpreterConfig.value = example.interpreterConfig;
  code.value = example.code;
  terminalPrefix.value = example.prefix;

  commandHistory.value = [
    {
      type: "output",
      text: `Yukigo REPL v0.1.0 — ${
        lang.charAt(0).toUpperCase() + lang.slice(1)
      } loaded`,
    },
  ];
  currentCommand.value = "";
  historyIndex.value = -1;
  compilationError.value = null;
}

function formatOutput(value) {
  // format PrimitiveValue to output in terminal container
  if (value === null || value === undefined) return "nil";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "True" : "False";
  if (typeof value === "string") return `"${value}"`;
  if (isRuntimeFunction(value)) return `Function ${value.identifier}`;
  if (isRuntimePredicate(value)) return `Predicate ${value.identifier}`;

  if (Array.isArray(value) && value.length > 0 && isLogicResult(value[0])) {
    if (value[0].solutions.size === 0)
      return value[0].success ? "true." : "false.";
    return value.map((res) => formatSingleLogicResult(res)).join(",\n") + ".";
  }
  if (isLogicResult(value)) {
    return Array.from(value.solutions)
      .map(([key, value]) => `${key} => ${value}`)
      .join("\n");
  }

  if (isRuntimeClass(value)) return `Class ${value.identifier}`;
  if (isRuntimeObject(value)) return `Object ${value.identifier}`;
  if (isLazyList(value)) return `LazyList`;
  if (Array.isArray(value)) {
    return "[" + value.map(formatOutput).join(", ") + "]";
  }
  return String(value);
}

function formatSingleLogicResult(res) {
  if (!res.success) return "false";
  if (res.solutions.size === 0) return "true";

  return Array.from(res.solutions)
    .map(([key, val]) => `${key} => ${val}`)
    .join(", ");
}

function scrollToBottom() {
  if (!terminalBodyRef.value) return;

  nextTick(() => {
    terminalBodyRef.value.scrollTo({
      top: terminalBodyRef.value.scrollHeight,
      behavior: "smooth",
    });
  });
}

function getCommandText(historyItem) {
  return historyItem.text.replace(languageExamples[selectedLanguage.value].prefixRemover, "");
}

function executeCommand() {
  const commandText = currentCommand.value.trim();
  if (!commandText) return;

  commandHistory.value.push({
    type: "input",
    text: `${terminalPrefix.value || "$"} ${commandText}`,
  });

  let output;
  if (commandText === ":help") {
    output = `Commands:\n  parse     → Generate Mulang AST\n  query     → Run structural queries\n  metrics   → Compute complexity`;
  } else {
    if (!interpreterInstance.value) {
      if (compilationError.value) {
        output = `Error: Cannot execute command. The source code has syntax errors.\n${compilationError.value}`;
      } else {
        output = "Error: Interpreter not initialized.";
      }
    } else {
      try {
        const expression = currentParser.value.parseExpression(
          `${terminalPrefix.value || ""} ${commandText}`
        );
        const result = interpreterInstance.value.evaluate(expression);
        output = formatOutput(result);
      } catch (err) {
        output = err.toString();
      }
    }
  }

  commandHistory.value.push({ type: "output", text: output });
  currentCommand.value = "";
  historyIndex.value = -1;

  scrollToBottom();
}

function navigateHistory(event) {
  const inputCommands = commandHistory.value.filter(
    (line) => line.type === "input"
  );
  if (inputCommands.length === 0) return;

  if (event.key === "ArrowUp") {
    event.preventDefault();
    if (historyIndex.value === -1) {
      historyIndex.value = inputCommands.length - 1;
    } else if (historyIndex.value > 0) {
      historyIndex.value--;
    }
    currentCommand.value = getCommandText(inputCommands[historyIndex.value]);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    if (historyIndex.value === -1) return;

    if (historyIndex.value < inputCommands.length - 1) {
      historyIndex.value++;
      currentCommand.value = getCommandText(inputCommands[historyIndex.value]);
    } else {
      historyIndex.value = -1;
      currentCommand.value = "";
    }
  }
}

onMounted(() => {
  inputRef.value?.focus();
});
</script>

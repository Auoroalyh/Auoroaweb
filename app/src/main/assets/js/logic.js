"use strict";

window.EditorLogic = (() => {

    const BLOCK_TYPES = {
        event: {
            name: "事件",
            description: "当某个事件发生时"
        },
        action: {
            name: "动作",
            description: "执行一个操作"
        },
        condition: {
            name: "条件",
            description: "判断一个条件是否成立"
        },
        delay: {
            name: "延迟",
            description: "等待指定时间"
        }
    };

    function createId() {
        if (
            window.crypto &&
            typeof window.crypto.randomUUID === "function"
        ) {
            return window.crypto.randomUUID();
        }

        return "logic-" + Date.now() +
            "-" + Math.random().toString(36).slice(2, 8);
    }

    function createBlock(type) {
        const definition = BLOCK_TYPES[type];

        if (!definition) {
            throw new Error("未知逻辑积木类型：" + type);
        }

        const defaults = {
            event: {
                label: "点击按钮时",
                targetId: ""
            },
            action: {
                label: "显示提示信息",
                value: "你好，世界！"
            },
            condition: {
                label: "判断条件",
                value: ""
            },
            delay: {
                label: "等待",
                value: "1000"
            }
        };

        return {
            id: createId(),
            type,
            name: definition.name,
            props: {
                ...defaults[type]
            }
        };
    }

    function addBlock(state, type) {
        state.logicBlocks.push(createBlock(type));
    }

    function removeBlock(state, id) {
        state.logicBlocks = state.logicBlocks.filter(
            block => block.id !== id
        );
    }

    function moveBlock(state, id, direction) {
        const index = state.logicBlocks.findIndex(
            block => block.id === id
        );

        if (index < 0) return;

        const nextIndex = index + direction;

        if (
            nextIndex < 0 ||
            nextIndex >= state.logicBlocks.length
        ) {
            return;
        }

        const current = state.logicBlocks[index];

        state.logicBlocks[index] =
            state.logicBlocks[nextIndex];

        state.logicBlocks[nextIndex] = current;
    }

    function getBlockTypes() {
        return JSON.parse(JSON.stringify(BLOCK_TYPES));
    }

    return {
        createBlock,
        addBlock,
        removeBlock,
        moveBlock,
        getBlockTypes
    };

})();

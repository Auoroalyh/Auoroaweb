"use strict";

window.ComponentLibrary = (() => {

    const definitions = {
        heading: {
            name: "标题",
            tag: "h2",
            defaults: {
                text: "这是一个标题",
                fontSize: "28px",
                color: "#20242d",
                textAlign: "left"
            }
        },

        text: {
            name: "文本",
            tag: "p",
            defaults: {
                text: "在这里输入文本内容",
                fontSize: "16px",
                color: "#333333",
                textAlign: "left"
            }
        },

        button: {
            name: "按钮",
            tag: "button",
            defaults: {
                text: "点击按钮",
                backgroundColor: "#7565ff",
                color: "#ffffff",
                fontSize: "14px",
                borderRadius: "6px"
            }
        },

        image: {
            name: "图片",
            tag: "img",
            defaults: {
                src: "",
                alt: "网页图片",
                width: "200px",
                height: "120px"
            }
        },

        input: {
            name: "输入框",
            tag: "input",
            defaults: {
                placeholder: "请输入内容",
                inputType: "text",
                width: "220px"
            }
        },

        container: {
            name: "容器",
            tag: "div",
            defaults: {
                text: "容器内容",
                backgroundColor: "#f2f3f8",
                padding: "20px",
                minHeight: "80px"
            }
        },

        row: {
            name: "横向布局",
            tag: "div",
            defaults: {
                gap: "12px",
                padding: "10px"
            }
        },

        column: {
            name: "纵向布局",
            tag: "div",
            defaults: {
                gap: "12px",
                padding: "10px"
            }
        },

        checkbox: {
            name: "复选框",
            tag: "input",
            defaults: {
                text: "选项",
                checked: false
            }
        },

        textarea: {
            name: "多行文本",
            tag: "textarea",
            defaults: {
                placeholder: "请输入多行内容",
                rows: 4,
                width: "240px"
            }
        }
    };

    function createId() {
        if (
            window.crypto &&
            typeof window.crypto.randomUUID === "function"
        ) {
            return window.crypto.randomUUID();
        }

        return (
            "component-" +
            Date.now() +
            "-" +
            Math.random().toString(36).slice(2, 10)
        );
    }

    function create(type) {
        const definition = definitions[type];

        if (!definition) {
            throw new Error("未知组件类型：" + type);
        }

        return {
            id: createId(),
            type,
            name: definition.name,
            props: JSON.parse(
                JSON.stringify(definition.defaults)
            )
        };
    }

    function getDefinition(type) {
        return definitions[type] || null;
    }

    function getAll() {
        return JSON.parse(JSON.stringify(definitions));
    }

    return {
        create,
        createId,
        getDefinition,
        getAll
    };

})();

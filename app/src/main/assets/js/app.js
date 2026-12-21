"use strict";

(() => {
    const STORAGE_KEY = "prospero-pyramid-project-v1";

    const canvas = document.getElementById("canvas");
    const propertiesPanel =
        document.getElementById("propertiesPanel");

    const codePreview =
        document.getElementById("codePreview");

    const statusText =
        document.getElementById("statusText");

    const componentCount =
        document.getElementById("componentCount");

    const emptyState =
        document.getElementById("emptyState");

    let clipboardComponent = null;
    let activeCodeTab = "html";
    let saveTimer = null;

    const state = {
        components: [],
        logicBlocks: [],
        selectedId: null
    };

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function setStatus(message) {
        statusText.textContent = message;
    }

    function getSelectedComponent() {
        return state.components.find(
            component => component.id === state.selectedId
        ) || null;
    }

    function recordHistory() {
        EditorHistory.record(state);
        updateHistoryButtons();
    }

    function updateHistoryButtons() {
        document.getElementById("undoBtn").disabled =
            !EditorHistory.canUndo();

        document.getElementById("redoBtn").disabled =
            !EditorHistory.canRedo();
    }

    function scheduleSave() {
        clearTimeout(saveTimer);

        saveTimer = setTimeout(() => {
            try {
                const savedState = {
                    components: state.components,
                    logicBlocks: state.logicBlocks
                };

                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify(savedState)
                );

                setStatus("已自动保存");
            } catch (error) {
                setStatus("保存失败：" + error.message);
            }
        }, 500);
    }

    function restoreSavedProject() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);

            if (!raw) return;

            const saved = JSON.parse(raw);

            if (Array.isArray(saved.components)) {
                state.components = saved.components;
            }

            if (Array.isArray(saved.logicBlocks)) {
                state.logicBlocks = saved.logicBlocks;
            }
        } catch (error) {
            console.error("读取自动保存失败：", error);
        }
    }

    function safeImageUrl(value) {
        if (!value) return "";

        const input = String(value).trim();

        if (
            input.startsWith("https://") ||
            input.startsWith("http://") ||
            input.startsWith("data:image/")
        ) {
            return input;
        }

        if (
            input.startsWith("./") ||
            input.startsWith("../")
        ) {
            return input;
        }

        return "";
    }

    function setStyle(element, properties) {
        const styleMap = {
            fontSize: "fontSize",
            color: "color",
            textAlign: "textAlign",
            backgroundColor: "backgroundColor",
            borderRadius: "borderRadius",
            padding: "padding",
            minHeight: "minHeight",
            width: "width",
            height: "height",
            gap: "gap"
        };

        Object.entries(styleMap).forEach(([key, cssKey]) => {
            if (properties[key] !== undefined) {
                element.style[cssKey] = String(properties[key]);
            }
        });

        if (properties.display === "flex") {
            element.style.display = "flex";
        }

        if (properties.flexDirection === "row") {
            element.style.flexDirection = "row";
        }

        if (properties.flexDirection === "column") {
            element.style.flexDirection = "column";
        }
    }

    function createComponentElement(component) {
        const wrapper = document.createElement("div");

        wrapper.className = "canvas-component";

        if (component.id === state.selectedId) {
            wrapper.classList.add("selected");
        }

        wrapper.dataset.id = component.id;
        wrapper.draggable = true;

        const label = document.createElement("span");

        label.className = "component-label";
        label.textContent = component.name;

        wrapper.appendChild(label);

        const props = component.props || {};

        let element;

        switch (component.type) {
            case "heading":
                element = document.createElement("h2");
                element.textContent = props.text || "";
                break;

            case "text":
                element = document.createElement("p");
                element.textContent = props.text || "";
                break;

            case "button":
                element = document.createElement("button");
                element.type = "button";
                element.textContent = props.text || "按钮";
                break;

            case "image":
                element = document.createElement("img");
                element.alt = props.alt || "";

                const imageUrl = safeImageUrl(props.src);

                if (imageUrl) {
                    element.src = imageUrl;
                } else {
                    element.alt = "尚未设置图片地址";
                    element.style.background = "#eeeeee";
                }

                break;

            case "input":
                element = document.createElement("input");
                element.type = props.inputType || "text";
                element.placeholder = props.placeholder || "";
                break;

            case "container":
                element = document.createElement("div");
                element.textContent = props.text || "";
                break;

            case "row":
                element = document.createElement("div");
                element.style.display = "flex";
                element.style.flexDirection = "row";
                element.style.alignItems = "center";
                break;

            case "column":
                element = document.createElement("div");
                element.style.display = "flex";
                element.style.flexDirection = "column";
                break;

            case "checkbox": {
                element = document.createElement("label");

                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.checked = Boolean(props.checked);

                const text = document.createElement("span");
                text.textContent = props.text || "选项";

                element.appendChild(checkbox);
                element.appendChild(text);
                break;
            }

            case "textarea":
                element = document.createElement("textarea");
                element.placeholder = props.placeholder || "";
                element.rows = Number(props.rows) || 4;
                break;

            default:
                element = document.createElement("div");
                element.textContent = "未知组件";
        }

        setStyle(element, props);

        wrapper.appendChild(element);

        wrapper.addEventListener("click", event => {
            event.stopPropagation();
            selectComponent(component.id);
        });

        wrapper.addEventListener("dragstart", event => {
            event.dataTransfer.setData(
                "application/prospero-component",
                component.id
            );

            event.dataTransfer.effectAllowed = "move";
        });

        return wrapper;
    }

    function renderCanvas() {
        canvas.replaceChildren();

        if (state.components.length === 0) {
            const placeholder = document.createElement("div");

            placeholder.className = "empty-state";

            const icon = document.createElement("div");
            icon.className = "empty-icon";
            icon.textContent = "✦";

            const heading = document.createElement("h2");
            heading.textContent = "开始创建你的网页";

            const paragraph = document.createElement("p");
            paragraph.textContent =
                "从左侧组件库添加组件到画布";

            const subtitle = document.createElement("span");
            subtitle.textContent =
                "PROSPERO PYRAMID VISUAL EDITOR";

            placeholder.append(
                icon,
                heading,
                paragraph,
                subtitle
            );

            canvas.appendChild(placeholder);
        } else {
            state.components.forEach(component => {
                canvas.appendChild(
                    createComponentElement(component)
                );
            });
        }

        componentCount.textContent =
            state.components.length + " 个组件";
    }

    function createPropertyField(labelText, key, value) {
        const wrapper = document.createElement("div");

        wrapper.className = "property-field";

        const label = document.createElement("label");
        label.textContent = labelText;

        const input = document.createElement("input");

        input.value = value === undefined ? "" : String(value);

        input.addEventListener("focus", () => {
            recordHistory();
        });

        input.addEventListener("input", () => {
            const component = getSelectedComponent();

            if (!component) return;

            component.props[key] = input.value;

            renderCanvas();
            updateCodePreview();
            scheduleSave();
        });

        wrapper.append(label, input);

        return wrapper;
    }

    function renderProperties() {
        propertiesPanel.replaceChildren();

        const component = getSelectedComponent();

        if (!component) {
            const empty = document.createElement("div");

            empty.className = "property-empty";

            const icon = document.createElement("div");
            icon.textContent = "◇";

            const title = document.createElement("p");
            title.textContent = "选择一个组件";

            const description = document.createElement("span");
            description.textContent =
                "选择画布中的组件后，可以在这里修改属性。";

            empty.append(icon, title, description);
            propertiesPanel.appendChild(empty);

            return;
        }

        const title = document.createElement("div");
        title.className = "property-field";

        const nameLabel = document.createElement("label");
        nameLabel.textContent = "组件类型";

        const nameValue = document.createElement("input");
        nameValue.value = component.name;
        nameValue.disabled = true;

        title.append(nameLabel, nameValue);
        propertiesPanel.appendChild(title);

        const propertyLabels = {
            text: "文本内容",
            src: "图片地址",
            alt: "图片说明",
            placeholder: "提示文字",
            inputType: "输入类型",
            fontSize: "字体大小",
            color: "文字颜色",
            backgroundColor: "背景颜色",
            textAlign: "文字对齐",
            borderRadius: "圆角",
            width: "宽度",
            height: "高度",
            padding: "内边距",
            minHeight: "最小高度",
            gap: "组件间距",
            rows: "文本行数",
            checked: "默认选中"
        };

        Object.entries(component.props).forEach(([key, value]) => {
            if (key === "checked") {
                const field = document.createElement("div");
                field.className = "property-field";

                const label = document.createElement("label");
                label.textContent = propertyLabels[key];

                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.checked = Boolean(value);

                checkbox.addEventListener("focus", () => {
                    recordHistory();
                });

                checkbox.addEventListener("change", () => {
                    component.props[key] = checkbox.checked;
                    renderCanvas();
                    updateCodePreview();
                    scheduleSave();
                });

                field.append(label, checkbox);
                propertiesPanel.appendChild(field);

                return;
            }

            propertiesPanel.appendChild(
                createPropertyField(
                    propertyLabels[key] || key,
                    key,
                    value
                )
            );
        });

        const copyButton = document.createElement("button");
        copyButton.className = "property-action";
        copyButton.textContent = "复制组件";
        copyButton.addEventListener("click", copySelectedComponent);

        const deleteButton = document.createElement("button");
        deleteButton.className = "property-action danger";
        deleteButton.textContent = "删除组件";
        deleteButton.addEventListener("click", deleteSelectedComponent);

        propertiesPanel.append(copyButton, deleteButton);
    }

    function selectComponent(id) {
        state.selectedId = id;

        renderCanvas();
        renderProperties();
        updateCodePreview();
    }

    function addComponent(type) {
        const component = ComponentLibrary.create(type);

        recordHistory();

        state.components.push(component);
        state.selectedId = component.id;

        render();
        scheduleSave();

        setStatus("已添加：" + component.name);
    }

    function deleteSelectedComponent() {
        if (!state.selectedId) return;

        recordHistory();

        state.components = state.components.filter(
            component => component.id !== state.selectedId
        );

        state.selectedId = null;

        render();
        scheduleSave();

        setStatus("组件已删除");
    }

    function copySelectedComponent() {
        const component = getSelectedComponent();

        if (!component) return;

        clipboardComponent = clone(component);

        setStatus("组件已复制");
    }

    function pasteComponent() {
        if (!clipboardComponent) return;

        recordHistory();

        const copy = clone(clipboardComponent);

        copy.id = ComponentLibrary.createId();
        copy.name = clipboardComponent.name + " 副本";

        state.components.push(copy);
        state.selectedId = copy.id;

        render();
        scheduleSave();

        setStatus("组件已粘贴");
    }

    function undo() {
        const previous = EditorHistory.undo(state);

        if (!previous) return;

        state.components = previous.components || [];
        state.logicBlocks = previous.logicBlocks || [];
        state.selectedId = previous.selectedId || null;

        render();
        scheduleSave();

        setStatus("已撤销");
    }

    function redo() {
        const next = EditorHistory.redo(state);

        if (!next) return;

        state.components = next.components || [];
        state.logicBlocks = next.logicBlocks || [];
        state.selectedId = next.selectedId || null;

        render();
        scheduleSave();

        setStatus("已重做");
    }

    function generatePreviewHTML() {
        const escapeHTML = value =>
            String(value ?? "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#39;");

        const elements = state.components.map(component => {
            const props = component.props || {};

            switch (component.type) {
                case "heading":
                    return "<h2>" +
                        escapeHTML(props.text) +
                        "</h2>";

                case "text":
                    return "<p>" +
                        escapeHTML(props.text) +
                        "</p>";

                case "button":
                    return "<button>" +
                        escapeHTML(props.text) +
                        "</button>";

                case "image": {
                    const src = safeImageUrl(props.src);

                    return src
                        ? '<img src="' + escapeHTML(src) +
                            '" alt="' + escapeHTML(props.alt) + '">'
                        : "<!-- 图片尚未设置地址 -->";
                }

                case "input":
                    return '<input type="' +
                        escapeHTML(props.inputType || "text") +
                        '" placeholder="' +
                        escapeHTML(props.placeholder) + '">';

                case "container":
                    return "<div>" +
                        escapeHTML(props.text) +
                        "</div>";

                case "row":
                    return '<div class="row"></div>';

                case "column":
                    return '<div class="column"></div>';

                case "checkbox":
                    return '<label><input type="checkbox">' +
                        escapeHTML(props.text) +
                        "</label>";

                case "textarea":
                    return "<textarea placeholder=\"" +
                        escapeHTML(props.placeholder) +
                        "\"></textarea>";

                default:
                    return "";
            }
        });

        return [
            "<!DOCTYPE html>",
            '<html lang="zh-CN">',
            "<head>",
            '<meta charset="UTF-8">',
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
            "<title>我的网页项目</title>",
            "</head>",
            "<body>",
            ...elements,
            "</body>",
            "</html>"
        ].join("\n");
    }

    function updateCodePreview() {
        if (activeCodeTab === "html") {
            codePreview.textContent = generatePreviewHTML();
        } else if (activeCodeTab === "css") {
            codePreview.textContent =
                "/* CSS 样式预览 */\n" +
                "body {\n" +
                "    font-family: Arial, sans-serif;\n" +
                "    margin: 0;\n" +
                "    padding: 20px;\n" +
                "}\n";
        } else {
            codePreview.textContent =
                "// JavaScript 代码预览\n" +
                "// 当前项目尚未生成自定义交互脚本。\n";
        }
    }

    function render() {
        renderCanvas();
        renderProperties();
        updateCodePreview();
        updateHistoryButtons();
    }

    // 组件库点击添加。
    document.querySelectorAll(".component-item").forEach(item => {
        item.addEventListener("click", () => {
            addComponent(item.dataset.component);
        });

        item.draggable = true;

        item.addEventListener("dragstart", event => {
            event.dataTransfer.setData(
                "application/prospero-new-component",
                item.dataset.component
            );

            event.dataTransfer.effectAllowed = "copy";
        });
    });

    // 画布接收组件拖放。
    canvas.addEventListener("dragover", event => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
    });

    canvas.addEventListener("drop", event => {
        event.preventDefault();

        const type = event.dataTransfer.getData(
            "application/prospero-new-component"
        );

        if (type) {
            addComponent(type);
        }
    });

    // 点击画布空白区域取消选择。
    canvas.addEventListener("click", event => {
        if (
            event.target === canvas ||
            event.target.classList.contains("empty-state")
        ) {
            state.selectedId = null;
            render();
        }
    });

    // 撤销和重做。
    document.getElementById("undoBtn")
        .addEventListener("click", undo);

    document.getElementById("redoBtn")
        .addEventListener("click", redo);

    // 搜索组件。
    document.getElementById("componentSearch")
        .addEventListener("input", event => {
            const keyword = event.target.value.toLowerCase();

            document.querySelectorAll(".component-item")
                .forEach(item => {
                    item.hidden = !item.textContent
                        .toLowerCase()
                        .includes(keyword);
                });
        });

    // 设备视图切换。
    document.querySelectorAll(".device-btn")
        .forEach(button => {
            button.addEventListener("click", () => {
                document.querySelectorAll(".device-btn")
                    .forEach(item => item.classList.remove("active"));

                button.classList.add("active");

                canvas.classList.remove(
                    "desktop",
                    "tablet",
                    "mobile"
                );

                canvas.classList.add(button.dataset.device);
            });
        });

    // 代码标签切换。
    document.querySelectorAll(".code-tab")
        .forEach(button => {
            button.addEventListener("click", () => {
                document.querySelectorAll(".code-tab")
                    .forEach(item => item.classList.remove("active"));

                button.classList.add("active");

                activeCodeTab = button.dataset.code;

                updateCodePreview();
            });
        });

    // 预览按钮。
    document.getElementById("previewBtn")
        .addEventListener("click", () => {
            const html = generatePreviewHTML();

            const blob = new Blob(
                [html],
                { type: "text/html;charset=utf-8" }
            );

            const url = URL.createObjectURL(blob);

            window.open(url, "_blank");

            setTimeout(() => URL.revokeObjectURL(url), 60000);
        });

    // ZIP 导出按钮由 exporter.js 接管。
    document.getElementById("exportBtn")
        .addEventListener("click", () => {
            if (
                window.ProjectExporter &&
                typeof window.ProjectExporter.exportProject === "function"
            ) {
                window.ProjectExporter.exportProject(state);
            } else {
                setStatus("导出模块尚未加载");
            }
        });

    // 快捷键：Ctrl/Cmd + Z、Ctrl/Cmd + Y、Ctrl/Cmd + C、Ctrl/Cmd + V。
    document.addEventListener("keydown", event => {
        const modifier = event.ctrlKey || event.metaKey;

        if (!modifier) return;

        const key = event.key.toLowerCase();

        if (key === "z" && !event.shiftKey) {
            event.preventDefault();
            undo();
        } else if (
            key === "y" ||
            (key === "z" && event.shiftKey)
        ) {
            event.preventDefault();
            redo();
        } else if (key === "c") {
            if (getSelectedComponent()) {
                event.preventDefault();
                copySelectedComponent();
            }
        } else if (key === "v") {
            if (clipboardComponent) {
                event.preventDefault();
                pasteComponent();
            }
        }
    });

    // 启动编辑器。
    restoreSavedProject();

    EditorHistory.initialize(state);

    render();

    setStatus("编辑器已就绪");

    window.ProsperoEditor = {
        getState: () => clone(state),
        addComponent,
        selectComponent,
        deleteSelectedComponent,
        copySelectedComponent,
        pasteComponent,
        undo,
        redo,
        render
    };

})();

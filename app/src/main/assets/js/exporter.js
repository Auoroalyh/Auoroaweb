"use strict";

window.ProjectExporter = (() => {

    function escapeHTML(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function safeImageUrl(value) {
        if (!value) return "";

        const url = String(value).trim();

        if (
            url.startsWith("https://") ||
            url.startsWith("http://") ||
            url.startsWith("data:image/")
        ) {
            return url;
        }

        if (
            url.startsWith("./") ||
            url.startsWith("../")
        ) {
            return url;
        }

        return "";
    }

    function generateHTML(state) {
        const components = Array.isArray(state.components)
            ? state.components
            : [];

        const htmlElements = components.map(component => {
            const props = component.props || {};

            switch (component.type) {
                case "heading":
                    return `<h2>${escapeHTML(props.text)}</h2>`;

                case "text":
                    return `<p>${escapeHTML(props.text)}</p>`;

                case "button":
                    return `<button type="button">${escapeHTML(props.text)}</button>`;

                case "image": {
                    const src = safeImageUrl(props.src);

                    if (!src) {
                        return "<!-- 图片尚未设置有效地址 -->";
                    }

                    return `<img src="${escapeHTML(src)}" alt="${escapeHTML(props.alt)}">`;
                }

                case "input":
                    return `<input type="${escapeHTML(props.inputType || "text")}" placeholder="${escapeHTML(props.placeholder)}">`;

                case "container":
                    return `<div class="container">${escapeHTML(props.text)}</div>`;

                case "row":
                    return '<div class="row"></div>';

                case "column":
                    return '<div class="column"></div>';

                case "checkbox":
                    return `<label><input type="checkbox"${props.checked ? " checked" : ""}>${escapeHTML(props.text)}</label>`;

                case "textarea":
                    return `<textarea rows="${Number(props.rows) || 4}" placeholder="${escapeHTML(props.placeholder)}"></textarea>`;

                default:
                    return "";
            }
        }).join("\n");

        return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>我的网页项目</title>
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
    <main class="page">
${htmlElements}
    </main>

    <script src="js/main.js"></script>
</body>
</html>`;
    }

    function generateCSS(state) {
        const components = Array.isArray(state.components)
            ? state.components
            : [];

        const rules = [];

        components.forEach((component, index) => {
            const props = component.props || {};
            const declarations = [];

            const styleMap = {
                fontSize: "font-size",
                color: "color",
                textAlign: "text-align",
                backgroundColor: "background-color",
                borderRadius: "border-radius",
                padding: "padding",
                minHeight: "min-height",
                width: "width",
                height: "height",
                gap: "gap"
            };

            Object.entries(styleMap).forEach(([key, cssName]) => {
                if (props[key] !== undefined && props[key] !== "") {
                    declarations.push(
                        `    ${cssName}: ${String(props[key])};`
                    );
                }
            });

            if (component.type === "row") {
                declarations.push("    display: flex;");
                declarations.push("    flex-direction: row;");
            }

            if (component.type === "column") {
                declarations.push("    display: flex;");
                declarations.push("    flex-direction: column;");
            }

            if (declarations.length > 0) {
                rules.push(
                    `.component-${index + 1} {\n` +
                    declarations.join("\n") +
                    "\n}"
                );
            }
        });

        return `* {
    box-sizing: border-box;
}

body {
    margin: 0;
    padding: 20px;
    font-family: Arial, "Microsoft YaHei", sans-serif;
    color: #20242d;
}

.page {
    width: 100%;
    max-width: 1100px;
    margin: 0 auto;
}

button {
    cursor: pointer;
}

img {
    max-width: 100%;
}

.row,
.column,
.container {
    padding: 10px;
}

${rules.join("\n\n")}
`;
    }

    function generateJS() {
        return `"use strict";

// Prospero Pyramid 导出项目脚本。
// 你可以在这里继续编写自己的网页交互逻辑。

document.addEventListener("DOMContentLoaded", () => {
    console.log("Prospero Pyramid project loaded.");
});
`;
    }

    function generateREADME() {
        return `# 我的网页项目

本项目由普洛斯佩罗金字塔（Prospero Pyramid）生成。

## 文件结构

- index.html：网页入口
- css/style.css：网页样式
- js/main.js：网页交互脚本

## 运行方法

使用浏览器打开 index.html 即可查看网页。

## 修改方法

可以直接修改 HTML、CSS 和 JavaScript 文件。
`;
    }

    function base64FromBlob(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => {
                const result = String(reader.result);
                const comma = result.indexOf(",");

                if (comma < 0) {
                    reject(new Error("无法读取 ZIP 数据"));
                    return;
                }

                resolve(result.slice(comma + 1));
            };

            reader.onerror = () => {
                reject(new Error("读取 ZIP 文件失败"));
            };

            reader.readAsDataURL(blob);
        });
    }

    async function exportProject(state) {
        if (typeof JSZip === "undefined") {
            alert("JSZip 未加载，请检查 lib/jszip.min.js 文件。");
            return;
        }

        try {
            const zip = new JSZip();

            zip.file("index.html", generateHTML(state));
            zip.file("css/style.css", generateCSS(state));
            zip.file("js/main.js", generateJS(state));
            zip.file("README.md", generateREADME());

            const blob = await zip.generateAsync({
                type: "blob",
                compression: "DEFLATE",
                compressionOptions: {
                    level: 6
                }
            });

            if (
                window.AndroidBridge &&
                typeof window.AndroidBridge.saveZip === "function"
            ) {
                const base64 = await base64FromBlob(blob);

                window.AndroidBridge.saveZip(
                    "Prospero-Pyramid-Project.zip",
                    base64
                );

                return;
            }

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = "Prospero-Pyramid-Project.zip";

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 60000);

        } catch (error) {
            console.error("项目导出失败：", error);

            alert("项目导出失败：" + error.message);
        }
    }

    return {
        exportProject,
        generateHTML,
        generateCSS,
        generateJS,
        generateREADME
    };

})();

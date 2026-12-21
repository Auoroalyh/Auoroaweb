"use strict";

window.EditorHistory = (() => {
    const MAX_HISTORY = 100;

    let undoStack = [];
    let redoStack = [];

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function initialize(state) {
        undoStack = [clone(state)];
        redoStack = [];
    }

    function record(state) {
        const snapshot = clone(state);
        const previous = undoStack[undoStack.length - 1];

        if (
            previous &&
            JSON.stringify(previous) === JSON.stringify(snapshot)
        ) {
            return;
        }

        undoStack.push(snapshot);

        if (undoStack.length > MAX_HISTORY) {
            undoStack.shift();
        }

        redoStack = [];
    }

    function undo(currentState) {
        if (undoStack.length <= 1) {
            return null;
        }

        redoStack.push(clone(currentState));
        undoStack.pop();

        return clone(undoStack[undoStack.length - 1]);
    }

    function redo(currentState) {
        if (redoStack.length === 0) {
            return null;
        }

        undoStack.push(clone(currentState));

        return clone(redoStack.pop());
    }

    function canUndo() {
        return undoStack.length > 1;
    }

    function canRedo() {
        return redoStack.length > 0;
    }

    function clear(state) {
        initialize(state);
    }

    return {
        initialize,
        record,
        undo,
        redo,
        canUndo,
        canRedo,
        clear
    };
})();

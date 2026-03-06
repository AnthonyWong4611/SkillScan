"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toTitle = toTitle;
exports.buildPriorityActions = buildPriorityActions;
function toTitle(description, maxWords = 6) {
    const words = description.trim().split(/\s+/).slice(0, maxWords);
    const title = words.join(' ');
    return title.length > 45 ? title.slice(0, 42) + '…' : title;
}
function buildPriorityActions(weaknesses, improvements) {
    const actions = [];
    const colorClasses = ['red', 'amber', 'blue'];
    const iconTypes = ['warning', 'bulb', 'create'];
    let id = 0;
    weaknesses.slice(0, 2).forEach((w) => {
        actions.push({
            id: `w-${id++}`,
            title: toTitle(w),
            description: w,
            iconType: 'warning',
            colorClass: colorClasses[actions.length % 3] ?? 'red',
        });
    });
    improvements.slice(0, Math.max(0, 5 - actions.length)).forEach((imp) => {
        actions.push({
            id: `i-${id++}`,
            title: toTitle(imp),
            description: imp,
            iconType: iconTypes[actions.length % 3] ?? 'bulb',
            colorClass: colorClasses[actions.length % 3] ?? 'amber',
        });
    });
    return actions;
}

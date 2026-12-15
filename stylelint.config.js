/** @type {import('stylelint').Config} */
export default {
    extends: [
        'stylelint-config-standard-scss',
        'stylelint-config-recess-order',
    ],
    ignoreFiles: ['dist/**'],
    rules: {
        // CSS-modulene brukes som styles.fooBar, så klassenavn og keyframes er camelCase
        'selector-class-pattern': null,
        'keyframes-name-pattern': null,
        // Navnene kommer fra Designsystemet (--dsc-*, --_ds-*)
        'custom-property-pattern': null,
        'selector-pseudo-class-no-unknown': [
            true,
            { ignorePseudoClasses: ['global', 'local'] },
        ],
    },
};

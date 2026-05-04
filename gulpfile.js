const { src, dest, task } = require('gulp');

task('build:icons', function() {
  return src('nodes/**/*.{svg,png}')
    .pipe(dest('dist/nodes'));
});

exports.default = task('build:icons');

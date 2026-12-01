const CopyPlugin = require('copy-webpack-plugin');
const path = require('path');
const postcss = require('postcss');

module.exports = {
  mode: 'production',
  experiments: {
    typescript: true,
  },
  entry: {
    content: './src/content.ts',
    popup: './src/popup.ts',
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].bundle.js',
    clean: true,
  },
  module: {
    rules: [
      {
        test: /\.css$/i,
        include: path.resolve(__dirname, 'src'),
        use: ['style-loader', 'css-loader', 'postcss-loader'],
      },
    ],
  },
  plugins: [
    new CopyPlugin({
      patterns: [
        {
          from: 'src',
          globOptions: {
            ignore: [
              '**/.DS_Store',
              '**/*.ts',
              '**/*.svg',
              '**/popup.css',
              '**/css/**',
            ]
          },
        },
        {
          from: 'src/css/*.css',
          to: 'content.css',
          transformAll(assets) {
            return assets
              .sort((a, b) => a.sourceFilename.localeCompare(b.sourceFilename))
              .map((asset) => {
                const preference = path.basename(asset.absoluteFilename, '.css');
                const css = postcss.parse(asset.data.toString());

                css.walkRules((rule) => {
                  // Keep specificity unchanged and handle commas inside :has().
                  rule.selectors = rule.selectors.map((selector) =>
                    `:where(html[data-simplify-youtube-hidden~="${preference}"]) ${selector}`
                  );
                });

                return css.toString();
              })
              .join('\n');
          },
        },
      ],
    }),
  ],
  resolve: {
    extensions: ['.ts'],
  },
  watchOptions: {
    ignored: ['**/dist', '**/node_modules']
  }
};

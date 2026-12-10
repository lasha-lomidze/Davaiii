// Extends app.json.
//
// With web.output "static", `expo start` server-renders every page request, and on Expo SDK 58
// that step intermittently fails after a file edit with `Requiring unknown module "N"`.
// Render on the client in development; production exports are still pre-rendered.
module.exports = ({ config }) => ({
  ...config,
  web: {
    ...config.web,
    output: process.env.NODE_ENV === 'production' ? config.web.output : 'single',
  },
});

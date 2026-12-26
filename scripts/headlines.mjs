// Weekly headlines. Everything is made up. Each line is [English, price move, Spanish].
// {name} is filled in with a made-up company, coin or property.
export const STOCK_NAMES = { PXL: "Pixelworks", CLDR: "Calder Chips", MEDI: "Medira Labs", CARE: "Carewell", SUNH: "Sunhollow Energy", PETR: "Petrel Oil", MRKT: "Marketbasket", TRND: "Trendline", HRBR: "Harbor Trust", VOLT: "Voltway Motors", AERO: "Aerolane", WATR: "Clearwater Utility" };
export const SHARE_NAMES = { PXL: "Pixelworks", CLDR: "Calder Chips", VOLT: "Voltway Motors", WATR: "Clearwater Utility" };
export const COIN_NAMES = { BLOK: "Blokcoin", ETHR: "Aether", SOLI: "Solstice", PUP: "PupCoin" };
export const HOME_NAMES = { GAR: "Elm Street garage", STU: "Dockside studio", CON: "Maple Court condo", HOU: "Birch Lane house", DUP: "Canal Road duplex", SHOP: "Market Square shop" };
export const BORROWER_NAMES = { CARE: "Carewell", PETR: "Petrel Oil", TRND: "Trendline" };

export const COMPANY = [
  ["{name} reports a stronger week than expected", .05, "{} informa una semana mejor de lo esperado"],
  ["{name} opens a new office and starts hiring", .03, "{} abre una oficina nueva y empieza a contratar"],
  ["{name} wins a long court case", .06, "{} gana un largo juicio"],
  ["{name} teams up with a bigger partner", .07, "{} se une a un socio más grande"],
  ["Customers praise the newest offer from {name}", .04, "Los clientes elogian la nueva oferta de {}"],
  ["{name} pays off a large part of its debt", .03, "{} paga gran parte de su deuda"],
  ["{name} delays a big project", -.05, "{} retrasa un proyecto importante"],
  ["Workers at {name} vote to strike", -.06, "Los trabajadores de {} votan ir a la huelga"],
  ["Costs climb faster than sales at {name}", -.04, "En {} los costos suben más rápido que las ventas"],
  ["A new rival takes customers from {name}", -.05, "Un nuevo rival le quita clientes a {}"],
  ["{name} lowers its forecast for the year", -.08, "{} rebaja su pronóstico para el año"],
  ["{name} has an outage and customers complain", -.04, "{} sufre una caída del servicio y los clientes se quejan"]
];

export const COIN = [
  ["A major app adds {name} payments", .10, "Una aplicación importante acepta pagos con {}"],
  ["{name} finishes a planned upgrade without trouble", .07, "{} termina sin problemas una mejora prevista"],
  ["More people open wallets to hold {name}", .06, "Más personas abren carteras para guardar {}"],
  ["A well known investor says they bought {name}", .09, "Un inversor conocido dice que compró {}"],
  ["Fees to send {name} drop sharply", .05, "Las comisiones para enviar {} bajan mucho"],
  ["A new exchange lists {name}", .08, "Una nueva plataforma empieza a ofrecer {}"],
  ["Developers flock to build on {name}", .07, "Muchos programadores quieren crear sobre {}"],
  ["The {name} network stops for several hours", -.11, "La red de {} se detiene varias horas"],
  ["A large holder sells a pile of {name}", -.09, "Un gran propietario vende muchas monedas de {}"],
  ["A security flaw is found in {name} software", -.12, "Descubren un fallo de seguridad en el programa de {}"],
  ["An exchange drops {name} from its list", -.10, "Una plataforma retira {} de su lista"],
  ["Online chatter about {name} goes quiet", -.05, "Ya casi no se habla de {} en internet"],
  ["Tax officials take a closer look at {name} traders", -.06, "Hacienda revisa más de cerca a quienes operan con {}"],
  ["A fake giveaway uses the {name} name, and trust slips", -.07, "Un falso sorteo usa el nombre de {} y baja la confianza"]
];

export const HOME = [
  ["A new park is approved beside {name}", .025, "Aprueban un parque nuevo junto a {}"],
  ["A popular school expands near {name}", .02, "Una escuela muy buscada crece cerca de {}"],
  ["A new bus route now stops by {name}", .015, "Una nueva línea de autobús para junto a {}"],
  ["Shops and cafes open on the block around {name}", .02, "Abren tiendas y cafés en la cuadra de {}"],
  ["Similar places near {name} sell above asking price", .03, "Lugares parecidos a {} se venden por encima del precio pedido"],
  ["The street outside {name} gets repaved and new lights", .01, "Repavimentan la calle de {} y ponen luces nuevas"],
  ["The flood map is redrawn to include {name}", -.03, "El nuevo mapa de inundaciones incluye a {}"],
  ["A noisy highway project is planned near {name}", -.025, "Planean una autopista ruidosa cerca de {}"],
  ["Several similar places near {name} sit unsold", -.02, "Varios lugares parecidos cerca de {} no se venden"],
  ["The local tax estimate for {name} goes up", -.015, "Sube la tasación para impuestos de {}"]
];

export const BORROWER = [
  ["{name} reports steady cash in the bank", -.003, "{} informa que mantiene dinero suficiente en el banco"],
  ["{name} pays a supplier bill early", -.001, "{} paga antes de tiempo a un proveedor"],
  ["A ratings firm praises the books at {name}", -.004, "Una agencia de calificación elogia las cuentas de {}"],
  ["{name} sells a spare building to raise cash", -.002, "{} vende un edificio que le sobra para juntar dinero"],
  ["{name} signs a steady multi-year customer", -.003, "{} firma con un cliente estable para varios años"],
  ["{name} cuts spending to protect its cash", -.002, "{} recorta gastos para cuidar su dinero"],
  ["{name} finishes refinancing an old loan", -.002, "{} termina de renegociar un préstamo antiguo"],
  ["{name} posts a better than expected quarter", -.003, "{} presenta un trimestre mejor de lo esperado"],
  ["{name} borrows more money than before", .003, "{} pide prestado más dinero que antes"],
  ["A ratings firm puts {name} under review", .006, "Una agencia de calificación pone a {} en revisión"],
  ["Sales slow at {name}", .004, "Las ventas de {} se frenan"],
  ["{name} asks lenders for more time on a payment", .010, "{} pide más plazo a sus prestamistas para un pago"],
  ["{name} replaces its finance chief without warning", .004, "{} cambia sin aviso a su jefe de finanzas"],
  ["A big customer leaves {name}", .005, "{} pierde un gran cliente"],
  ["{name} reports an unexpected loss", .007, "{} anuncia una pérdida inesperada"],
  ["Repair costs surprise {name}", .003, "Costos de reparación inesperados golpean a {}"],
  ["{name} skips its yearly forecast", .003, "{} no publica su pronóstico anual"],
  ["{name} pays back a loan ahead of schedule", -.004, "{} devuelve un préstamo antes de plazo"]
];

// Goods and currencies. Each line is [English, { ticker: move }, Spanish].
export const GOODS = [
  ["Jewelry makers place big gold orders", { GOLD: .03 }, "Los joyeros hacen grandes pedidos de oro"],
  ["A new gold mine starts digging", { GOLD: -.03 }, "Una nueva mina de oro empieza a producir"],
  ["Central banks add gold to their reserves", { GOLD: .04 }, "Los bancos centrales guardan más oro"],
  ["Savers move money from gold into savings accounts", { GOLD: -.025 }, "Los ahorradores pasan dinero del oro a cuentas de ahorro"],
  ["Worries about banks send buyers to gold", { GOLD: .045 }, "El miedo sobre los bancos lleva compradores al oro"],
  ["A large fund sells part of its gold", { GOLD: -.035 }, "Un gran fondo vende parte de su oro"],
  ["Gold demand rises during wedding season", { GOLD: .02 }, "La demanda de oro sube en temporada de bodas"],
  ["A pipeline closes for repairs", { OIL: .06 }, "Un oleoducto cierra por reparaciones"],
  ["Oil storage tanks are nearly full", { OIL: -.07 }, "Los depósitos de petróleo están casi llenos"],
  ["A cold winter lifts fuel demand", { OIL: .05 }, "Un invierno frío sube la demanda de combustible"],
  ["People drive less, and fuel sales fall", { OIL: -.05 }, "La gente conduce menos y se vende menos combustible"],
  ["A storm shuts offshore oil platforms", { OIL: .07 }, "Una tormenta cierra plataformas de petróleo en el mar"],
  ["Oil producers agree to pump more", { OIL: -.07 }, "Los productores de petróleo acuerdan bombear más"],
  ["Airlines report booming travel, lifting fuel demand", { OIL: .035 }, "Las aerolíneas viajan llenas y sube la demanda de combustible"],
  ["Spring rain helps wheat fields", { WHT: -.05 }, "Las lluvias de primavera ayudan al trigo"],
  ["Dry soil threatens the wheat crop", { WHT: .08 }, "La tierra seca amenaza la cosecha de trigo"],
  ["A port strike holds up wheat shipments", { WHT: .05 }, "Una huelga en el puerto frena los envíos de trigo"],
  ["Farmers plant much more wheat this season", { WHT: -.06 }, "Los agricultores siembran mucho más trigo esta temporada"],
  ["Pests damage wheat in key farm regions", { WHT: .07 }, "Las plagas dañan el trigo en regiones clave"],
  ["A big buyer cancels wheat orders", { WHT: -.05 }, "Un gran comprador cancela pedidos de trigo"],
  ["Flour mills stock up ahead of winter", { WHT: .03 }, "Los molinos compran reservas antes del invierno"],
  ["Electric car factories order more copper", { COPR: .06 }, "Las fábricas de autos eléctricos piden más cobre"],
  ["A large copper mine reopens", { COPR: -.05 }, "Reabre una gran mina de cobre"],
  ["Miners strike at a major copper site", { COPR: .07 }, "Hay huelga en una importante mina de cobre"],
  ["Home building slows, and copper piles up", { COPR: -.06 }, "Se construyen menos casas y el cobre se acumula"],
  ["A big rail project needs tons of wire", { COPR: .04 }, "Un gran proyecto de trenes necesita mucho cable"],
  ["Recycled copper floods the market", { COPR: -.04 }, "El cobre reciclado inunda el mercado"],
  ["Factories report a busy month, lifting copper", { COPR: .035 }, "Las fábricas tienen un buen mes y sube el cobre"],
  ["Heavy rain slows the coffee harvest", { COFF: .07 }, "Las lluvias fuertes retrasan la cosecha de café"],
  ["New coffee farms produce their first big crop", { COFF: -.07 }, "Nuevas fincas de café dan su primera gran cosecha"],
  ["Coffee shops report record sales", { COFF: .04 }, "Las cafeterías venden más que nunca"],
  ["A plant disease spreads across coffee farms", { COFF: .11 }, "Una enfermedad se extiende por los cafetales"],
  ["Warehouses are full of last year's coffee", { COFF: -.06 }, "Los almacenes están llenos de café del año pasado"],
  ["Shipping costs fall, and coffee gets cheaper to move", { COFF: -.04 }, "Baja el costo del transporte y mover café es más barato"],
  ["Ideal weather points to a large coffee crop", { COFF: -.05 }, "El buen tiempo anuncia una gran cosecha de café"],
  ["Norvia finds it sold more fish and timber abroad", { NOK: .02 }, "Norvia vende más pescado y madera al exterior"],
  ["Norvia cuts its interest rate", { NOK: -.025 }, "Norvia baja su tasa de interés"],
  ["Norvia reports strong job growth", { NOK: .02 }, "Norvia informa que hay mucho más empleo"],
  ["A budget gap worries Norvia's lenders", { NOK: -.02 }, "Un hueco en el presupuesto preocupa a quienes prestan a Norvia"],
  ["Tourists crowd Norvia and buy krone", { NOK: .015 }, "Los turistas llenan Norvia y compran coronas"],
  ["Norvia's factories have a weak month", { NOK: -.015 }, "Las fábricas de Norvia tienen un mes flojo"],
  ["Norvia signs a new trade deal", { NOK: .025 }, "Norvia firma un nuevo acuerdo comercial"],
  ["Food prices jump again in Talani", { TAL: -.07 }, "Los alimentos vuelven a subir mucho en Talani"],
  ["Talani's central bank lifts rates hard", { TAL: .06 }, "El banco central de Talani sube las tasas con fuerza"],
  ["Protests disrupt business in Talani", { TAL: -.08 }, "Las protestas frenan los negocios en Talani"],
  ["Talani receives an emergency loan", { TAL: .07 }, "Talani recibe un préstamo de emergencia"],
  ["Savers in Talani rush to buy dollars", { TAL: -.06 }, "Los ahorradores de Talani corren a comprar dólares"],
  ["Inflation in Talani slows a little", { TAL: .04 }, "La inflación en Talani se frena un poco"],
  ["Talani delays paying a debt", { TAL: -.09 }, "Talani retrasa el pago de una deuda"],
  ["Money flows into steady Zeffra", { ZEF: .02 }, "Entra dinero en la tranquila Zeffra"],
  ["Zeffra's bank moves to hold the franc down", { ZEF: -.02 }, "El banco de Zeffra actúa para frenar el franco"],
  ["Zeffra reports a large trade surplus", { ZEF: .012 }, "Zeffra vende al exterior mucho más de lo que compra"],
  ["Zeffra trims its interest rate", { ZEF: -.012 }, "Zeffra recorta su tasa de interés"],
  ["Calm markets leave less demand for the franc", { ZEF: -.01 }, "Con los mercados en calma se busca menos el franco"],
  ["Trouble abroad sends savers to the franc", { ZEF: .025 }, "Los problemas fuera llevan ahorradores al franco"]
];
